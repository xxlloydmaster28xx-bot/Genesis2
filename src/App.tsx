import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  ChapterId,
  LetterConfig,
  loadSavedConfig,
  resetCustomConfig,
  saveCustomConfig,
} from './config/letterConfig';
import {
  subscribeToGlobalConfig,
  subscribeToGlobalHighScore,
  submitGlobalHighScore,
} from './utils/firebase';
import { sound } from './utils/sound';
import { preloadAllSprites } from './utils/sprites';
import { StarfieldBackground } from './components/StarfieldBackground';
import { StartScreen } from './components/StartScreen';
import { CarouselScreen } from './components/CarouselScreen';
import { Game1SpaceShooter } from './components/games/Game1SpaceShooter';
import { Game2RowletBoss } from './components/games/Game2RowletBoss';
import { Game3PokemonWorld } from './components/games/Game3PokemonWorld';
import { Game4MarioMice } from './components/games/Game4MarioMice';
import { Game5PromTetris } from './components/games/Game5PromTetris';
import { Game6SoulKnight } from './components/games/Game6SoulKnight';
import { FinaleScreen } from './components/FinaleScreen';
import { DevDashboardModal } from './components/DevDashboardModal';

type ScreenView =
  | { type: 'start' }
  | { type: 'carousel' }
  | { type: 'game'; chapter: ChapterId }
  | { type: 'finale' };

interface LocalPhoneProgress {
  completedChapters: ChapterId[];
  hasFinishedLetter: boolean;
  localScore: number;
  localHighScore: number;
}

const PROGRESS_STORAGE_KEY = 'love_letter_arcade_progress_v1';

function loadPhoneProgress(): LocalPhoneProgress {
  if (typeof window === 'undefined') {
    return {
      completedChapters: [],
      hasFinishedLetter: false,
      localScore: 0,
      localHighScore: 3120,
    };
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      return {
        completedChapters: [],
        hasFinishedLetter: false,
        localScore: 0,
        localHighScore: 3120,
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalPhoneProgress>;
    return {
      completedChapters: Array.isArray(parsed.completedChapters)
        ? parsed.completedChapters.filter((n): n is ChapterId => n >= 1 && n <= 6)
        : [],
      hasFinishedLetter: Boolean(parsed.hasFinishedLetter),
      localScore: typeof parsed.localScore === 'number' ? parsed.localScore : 0,
      localHighScore:
        typeof parsed.localHighScore === 'number' ? Math.max(3120, parsed.localHighScore) : 3120,
    };
  } catch {
    return {
      completedChapters: [],
      hasFinishedLetter: false,
      localScore: 0,
      localHighScore: 3120,
    };
  }
}

function savePhoneProgress(p: LocalPhoneProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore quota errors
  }
}

export default function App() {
  const [initialProgress] = useState<LocalPhoneProgress>(() => loadPhoneProgress());
  const [config, setConfig] = useState<LetterConfig>(() => loadSavedConfig());
  const [view, setView] = useState<ScreenView>({ type: 'start' });
  const [completedChapters, setCompletedChapters] = useState<Set<ChapterId>>(
    () => new Set(initialProgress.completedChapters)
  );
  const [hasFinishedLetter, setHasFinishedLetter] = useState<boolean>(
    initialProgress.hasFinishedLetter
  );
  const [localScore, setLocalScore] = useState<number>(initialProgress.localScore);
  const [localHighScore, setLocalHighScore] = useState<number>(initialProgress.localHighScore);
  const [globalHighScore, setGlobalHighScore] = useState<number>(3120);
  const [unlockAll, setUnlockAll] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showDevDashboard, setShowDevDashboard] = useState(false);

  const highScore = Math.max(3120, localHighScore, globalHighScore);
  const scoreRef = useRef(localScore);
  scoreRef.current = localScore;
  const highScoreRef = useRef(highScore);
  highScoreRef.current = highScore;

  useEffect(() => {
    preloadAllSprites(config);
  }, [config]);

  // Subscribe to global Firestore config & global high score so developer updates apply to everyone
  useEffect(() => {
    const unsubConfig = subscribeToGlobalConfig(loadSavedConfig(), (merged) => {
      setConfig(merged);
      saveCustomConfig(merged);
    });
    const unsubScore = subscribeToGlobalHighScore((remoteHi) => {
      setGlobalHighScore((prev) => Math.max(prev, remoteHi));
    });
    return () => {
      unsubConfig();
      unsubScore();
    };
  }, []);

  // Persist per-phone progress in localStorage
  useEffect(() => {
    savePhoneProgress({
      completedChapters: Array.from(completedChapters),
      hasFinishedLetter,
      localScore,
      localHighScore,
    });
  }, [completedChapters, hasFinishedLetter, localScore, localHighScore]);

  // Secret Developer Dashboard shortcut: Ctrl + Shift + D (or Alt + Shift + D)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey || e.altKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        sound.playClick();
        setShowDevDashboard((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    if (!next) sound.playClick();
  };

  const handleAddScore = useCallback((pts: number) => {
    if (pts <= 0) return;
    const nextScore = scoreRef.current + pts;
    scoreRef.current = nextScore;
    setLocalScore(nextScore);

    if (nextScore > highScoreRef.current) {
      highScoreRef.current = nextScore;
      setLocalHighScore(nextScore);
      void submitGlobalHighScore(nextScore);
    }
  }, []);

  const markCompleted = (id: ChapterId) => {
    setCompletedChapters((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (id === 6) {
      setHasFinishedLetter(true);
    }
  };

  const handleSaveConfig = (next: LetterConfig) => {
    setConfig(next);
    saveCustomConfig(next);
  };

  const handleResetConfig = () => {
    const def = resetCustomConfig();
    setConfig(def);
  };

  return (
    <div className="relative min-h-screen w-full bg-[#070914] text-slate-100 overflow-x-hidden">
      <StarfieldBackground density={100} speedMultiplier={view.type === 'start' ? 1 : 0.65} />

      {/* Persistent Top-Right Mute Toggle */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute 8-bit sound effects' : 'Mute 8-bit sound effects'}
        title={muted ? 'Unmute audio' : 'Mute audio'}
        className="fixed top-4 right-4 z-50 w-10 h-10 rounded-xl bg-slate-900/85 border border-slate-700/80 hover:border-amber-400 text-slate-200 hover:text-amber-300 flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-amber-300"
      >
        {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {view.type === 'start' && (
        <StartScreen
          config={config}
          currentScore={localScore}
          highScore={highScore}
          hasFinishedLetter={hasFinishedLetter}
          onStart={() => setView({ type: 'carousel' })}
          onSecretDevOpen={() => setShowDevDashboard(true)}
        />
      )}

      {view.type === 'carousel' && (
        <CarouselScreen
          config={config}
          completedChapters={completedChapters}
          unlockAll={unlockAll || hasFinishedLetter}
          onSelectChapter={(chapter) => setView({ type: 'game', chapter })}
          onBackToStart={() => setView({ type: 'start' })}
          onOpenFinale={() => setView({ type: 'finale' })}
          onSecretDevOpen={() => setShowDevDashboard(true)}
        />
      )}

      {view.type === 'game' && view.chapter === 1 && (
        <Game1SpaceShooter
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(1);
            setView({ type: 'game', chapter: 2 });
          }}
        />
      )}

      {view.type === 'game' && view.chapter === 2 && (
        <Game2RowletBoss
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(2);
            setView({ type: 'game', chapter: 3 });
          }}
        />
      )}

      {view.type === 'game' && view.chapter === 3 && (
        <Game3PokemonWorld
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(3);
            setView({ type: 'game', chapter: 4 });
          }}
        />
      )}

      {view.type === 'game' && view.chapter === 4 && (
        <Game4MarioMice
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(4);
            setView({ type: 'game', chapter: 5 });
          }}
        />
      )}

      {view.type === 'game' && view.chapter === 5 && (
        <Game5PromTetris
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(5);
            setView({ type: 'game', chapter: 6 });
          }}
        />
      )}

      {view.type === 'game' && view.chapter === 6 && (
        <Game6SoulKnight
          config={config}
          onAddScore={handleAddScore}
          onBack={() => setView({ type: 'carousel' })}
          onComplete={() => {
            markCompleted(6);
            setView({ type: 'finale' });
          }}
        />
      )}

      {view.type === 'finale' && (
        <FinaleScreen
          config={config}
          highScore={highScore}
          onReplayAll={() => {
            setLocalScore(0);
            setView({ type: 'start' });
          }}
        />
      )}

      {showDevDashboard && (
        <DevDashboardModal
          config={config}
          unlockAll={unlockAll}
          onSaveConfig={handleSaveConfig}
          onResetConfig={handleResetConfig}
          onToggleUnlockAll={() => setUnlockAll((u) => !u)}
          onJumpToChapter={(id) => setView({ type: 'game', chapter: id })}
          onJumpToFinale={() => {
            setHasFinishedLetter(true);
            setView({ type: 'finale' });
          }}
          onClose={() => setShowDevDashboard(false)}
        />
      )}
    </div>
  );
}
