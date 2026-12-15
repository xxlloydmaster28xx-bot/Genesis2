import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_LETTER_CONFIG, LetterConfig } from '../config/letterConfig';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export async function signInDeveloper(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutDeveloper(): Promise<void> {
  await signOut(auth);
}

export function subscribeToGlobalConfig(
  baseConfig: LetterConfig,
  onUpdate: (merged: LetterConfig) => void
): Unsubscribe {
  const path = 'app_config/global';
  const ref = doc(db, 'app_config', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      const words1 =
        typeof d.game1FullLine === 'string'
          ? d.game1FullLine.trim().split(/\s+/).filter(Boolean)
          : baseConfig.game1.words;

      const clueWords = Array.isArray(d.game3ClueWords) ? d.game3ClueWords : [];
      const clueDescs = Array.isArray(d.game3ClueDescs) ? d.game3ClueDescs : [];

      const mergedClues = baseConfig.game3.pokemonClues.map((orig, idx) => ({
        name: orig.name,
        highlightWord:
          typeof clueWords[idx] === 'string' && clueWords[idx] ? clueWords[idx] : orig.highlightWord,
        description:
          typeof clueDescs[idx] === 'string' && clueDescs[idx] ? clueDescs[idx] : orig.description,
      }));

      const bottom =
        typeof d.game5Bottom === 'string' ? d.game5Bottom : baseConfig.game5.gridLines.bottom;
      const middle =
        typeof d.game5Middle === 'string' ? d.game5Middle : baseConfig.game5.gridLines.middle;
      const top = typeof d.game5Top === 'string' ? d.game5Top : baseConfig.game5.gridLines.top;

      const links = Array.isArray(d.finaleLinks)
        ? d.finaleLinks
            .filter(
              (item): item is { label: string; url: string } =>
                Boolean(item && typeof item.label === 'string' && typeof item.url === 'string')
            )
            .slice(0, 10)
        : baseConfig.finale.links;

      const qrImages = Array.isArray(d.finaleQrImages)
        ? d.finaleQrImages
            .filter(
              (item): item is { caption: string; imageUrl: string } =>
                Boolean(
                  item && typeof item.caption === 'string' && typeof item.imageUrl === 'string'
                )
            )
            .slice(0, 6)
        : baseConfig.finale.qrImages;

      onUpdate({
        ...baseConfig,
        game1: {
          ...baseConfig.game1,
          fullLine: typeof d.game1FullLine === 'string' ? d.game1FullLine : baseConfig.game1.fullLine,
          words: words1.length >= 2 ? words1 : baseConfig.game1.words,
        },
        game2: {
          ...baseConfig.game2,
          loreHint: typeof d.game2LoreHint === 'string' ? d.game2LoreHint : baseConfig.game2.loreHint,
        },
        game3: {
          ...baseConfig.game3,
          pokemonClues: mergedClues,
          fullLine: mergedClues.map((c) => c.highlightWord).join(', '),
          endHint: typeof d.game3EndHint === 'string' ? d.game3EndHint : baseConfig.game3.endHint,
        },
        game5: {
          ...baseConfig.game5,
          gridLines: { bottom, middle, top },
          fullLine: `${bottom} ${middle} ${top}?`,
        },
        finale: {
          ...baseConfig.finale,
          promptQuestion:
            typeof d.finalePromptQuestion === 'string'
              ? d.finalePromptQuestion
              : baseConfig.finale.promptQuestion,
          extraMessage:
            typeof d.finaleExtraMessage === 'string'
              ? d.finaleExtraMessage
              : baseConfig.finale.extraMessage,
          links,
          qrImages,
          catEasterEggNote:
            typeof d.catEasterEggNote === 'string' && d.catEasterEggNote.trim().length > 0
              ? d.catEasterEggNote
              : baseConfig.finale.catEasterEggNote,
        },
        telegram: {
          ...baseConfig.telegram,
          enabled:
            typeof d.telegramEnabled === 'boolean'
              ? d.telegramEnabled
              : baseConfig.telegram.enabled,
          chatId:
            typeof d.telegramChatId === 'string'
              ? d.telegramChatId
              : baseConfig.telegram.chatId,
          endpointUrl:
            typeof d.telegramEndpointUrl === 'string' && d.telegramEndpointUrl.trim().length > 0
              ? d.telegramEndpointUrl
              : baseConfig.telegram.endpointUrl,
        },
        sprites: {
          ...baseConfig.sprites,
          marioPlayerUrl:
            typeof d.marioPlayerUrl === 'string'
              ? d.marioPlayerUrl
              : baseConfig.sprites.marioPlayerUrl,
        },
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveGlobalConfigToFirestore(cfg: LetterConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as developer first to publish global changes to everyone.');
  }
  const path = 'app_config/global';
  const ref = doc(db, 'app_config', 'global');

  const payload = {
    game1FullLine: cfg.game1.fullLine.slice(0, 200),
    game2LoreHint: cfg.game2.loreHint.slice(0, 300),
    game3ClueWords: cfg.game3.pokemonClues
      .slice(0, 3)
      .map((c) => (c.highlightWord || 'CLUE').slice(0, 40)),
    game3ClueDescs: cfg.game3.pokemonClues
      .slice(0, 3)
      .map((c) => (c.description || '').slice(0, 240)),
    game3EndHint: cfg.game3.endHint.slice(0, 200),
    game5Bottom: cfg.game5.gridLines.bottom.slice(0, 60),
    game5Middle: cfg.game5.gridLines.middle.slice(0, 60),
    game5Top: cfg.game5.gridLines.top.slice(0, 60),
    finalePromptQuestion: cfg.finale.promptQuestion.slice(0, 200),
    finaleExtraMessage: cfg.finale.extraMessage.slice(0, 5000),
    finaleLinks: cfg.finale.links.slice(0, 10).map((l) => ({
      label: (l.label || 'Link').slice(0, 120),
      url: (l.url || 'https://').slice(0, 500),
    })),
    finaleQrImages: cfg.finale.qrImages.slice(0, 6).map((q) => ({
      caption: (q.caption || 'QR Code').slice(0, 120),
      imageUrl: (q.imageUrl || '').slice(0, 120000),
    })),
    marioPlayerUrl: (cfg.sprites.marioPlayerUrl || '').slice(0, 500),
    catEasterEggNote: (cfg.finale.catEasterEggNote || '').slice(0, 800),
    telegramEnabled: Boolean(cfg.telegram?.enabled),
    telegramChatId: String(cfg.telegram?.chatId || '').trim().slice(0, 64),
    telegramEndpointUrl: String(cfg.telegram?.endpointUrl || '/api/telegram')
      .trim()
      .slice(0, 300),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToGlobalHighScore(onScore: (highScore: number) => void): Unsubscribe {
  const path = 'arcade_stats/global';
  const ref = doc(db, 'arcade_stats', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const val = snap.data()?.highScore;
      if (typeof val === 'number' && val >= 3120) {
        onScore(val);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function submitGlobalHighScore(newScore: number): Promise<void> {
  const clamped = Math.min(9999999, Math.floor(newScore));
  if (clamped <= 3120) return;
  const path = 'arcade_stats/global';
  const ref = doc(db, 'arcade_stats', 'global');
  try {
    await setDoc(ref, {
      highScore: clamped,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-fatal if a race condition tried to write a lower score than current global high score
    console.warn('High score sync skipped:', error);
  }
}

export { DEFAULT_LETTER_CONFIG };
