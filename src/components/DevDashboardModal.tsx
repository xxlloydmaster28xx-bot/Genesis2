import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BellRing,
  Cloud,
  Link2,
  LogIn,
  LogOut,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Send,
  Terminal,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { ChapterId, LetterConfig } from '../config/letterConfig';
import {
  saveGlobalConfigToFirestore,
  signInDeveloper,
  signOutDeveloper,
  subscribeAuth,
} from '../utils/firebase';
import { sound } from '../utils/sound';

interface DevDashboardModalProps {
  config: LetterConfig;
  unlockAll: boolean;
  onSaveConfig: (next: LetterConfig) => void;
  onResetConfig: () => void;
  onToggleUnlockAll: () => void;
  onJumpToChapter: (id: ChapterId) => void;
  onJumpToFinale: () => void;
  onClose: () => void;
}

function resizeQrFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') return reject(new Error('Invalid image'));
      const img = new Image();
      img.onerror = () => resolve(reader.result as string);
      img.onload = () => {
        const maxSide = 220;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(reader.result as string);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const DevDashboardModal: React.FC<DevDashboardModalProps> = ({
  config,
  unlockAll,
  onSaveConfig,
  onResetConfig,
  onToggleUnlockAll,
  onJumpToChapter,
  onJumpToFinale,
  onClose,
}) => {
  const [draft, setDraft] = useState<LetterConfig>(() => JSON.parse(JSON.stringify(config)));
  const [user, setUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [testingTg, setTestingTg] = useState(false);
  const [tgFeedback, setTgFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    const unsub = subscribeAuth((u) => setUser(u));
    return () => unsub();
  }, []);

  const handleSave = async () => {
    sound.playCatch();
    setSaving(true);
    setStatusMsg(null);
    const cleanedWords = draft.game1.fullLine.trim().split(/\s+/).filter(Boolean);
    const updated: LetterConfig = {
      ...draft,
      game1: {
        ...draft.game1,
        words: cleanedWords.length >= 2 ? cleanedWords : draft.game1.words,
      },
      game3: {
        ...draft.game3,
        fullLine: draft.game3.pokemonClues.map((p) => p.highlightWord).join(', '),
      },
      game5: {
        ...draft.game5,
        fullLine: `${draft.game5.gridLines.bottom} ${draft.game5.gridLines.middle} ${draft.game5.gridLines.top}?`,
      },
      telegram: {
        enabled: Boolean(draft.telegram?.enabled),
        chatId: (draft.telegram?.chatId || '').trim(),
        endpointUrl: (draft.telegram?.endpointUrl || '/api/telegram').trim() || '/api/telegram',
      },
    };
    onSaveConfig(updated);
    setDraft(updated);

    if (user) {
      try {
        await saveGlobalConfigToFirestore(updated);
        setStatusMsg({ text: 'Published globally to all players!', ok: true });
      } catch (err) {
        setStatusMsg({
          text:
            err instanceof Error && err.message.includes('insufficient permissions')
              ? 'Saved locally (your Google account is not admin for global publish).'
              : 'Saved locally (global sync error — check connection).',
          ok: false,
        });
      }
    } else {
      setStatusMsg({
        text: 'Saved on this device! Sign in with Google above to publish globally.',
        ok: true,
      });
    }
    setSaving(false);
  };

  const handleTestTelegram = async () => {
    sound.playClick();
    setTestingTg(true);
    setTgFeedback(null);
    const endpoint = (draft.telegram?.endpointUrl || '/api/telegram').trim() || '/api/telegram';
    const chatId = (draft.telegram?.chatId || '').trim();
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isTest: true, chatId }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setTgFeedback({
          text: data.error || `Failed (HTTP ${res.status})`,
          ok: false,
        });
      } else {
        sound.playCatch();
        setTgFeedback({
          text: 'Test message delivered to Telegram!',
          ok: true,
        });
      }
    } catch (err) {
      setTgFeedback({
        text: err instanceof Error ? err.message : 'Network error calling Telegram endpoint.',
        ok: false,
      });
    }
    setTestingTg(false);
  };

  const handleAddLink = () => {
    setDraft({
      ...draft,
      finale: {
        ...draft.finale,
        links: [...draft.finale.links, { label: 'My Special Link', url: 'https://' }],
      },
    });
  };

  const handleAddQr = () => {
    setDraft({
      ...draft,
      finale: {
        ...draft.finale,
        qrImages: [...draft.finale.qrImages, { caption: 'Scan me!', imageUrl: '' }],
      },
    });
  };

  const handleQrFileUpload = async (idx: number, file: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await resizeQrFileToDataUrl(file);
      const nextQrs = [...draft.finale.qrImages];
      nextQrs[idx] = { ...nextQrs[idx], imageUrl: dataUrl };
      setDraft({
        ...draft,
        finale: { ...draft.finale, qrImages: nextQrs },
      });
    } catch {
      // ignore invalid file
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-[0_0_50px_rgba(251,191,36,0.25)] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-pixel text-xs sm:text-sm text-amber-300">
                SECRET DEVELOPER DASHBOARD
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Customize lines, Finale paragraphs, QR codes, links, Telegram alerts &amp; global sync
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Close Developer Dashboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-6 text-sm">
          {/* Global Sync Auth Panel */}
          <section className="rounded-xl bg-sky-950/35 border border-sky-500/35 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-5 h-5 text-sky-300 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-sky-200">
                  Global Cloud Sync (Applies Changes to Every Phone/Visitor)
                </div>
                <div className="text-xs text-slate-400">
                  {user
                    ? `Signed in as ${user.email}`
                    : 'Sign in with your developer Google account to push changes to everyone.'}
                </div>
              </div>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => void signOutDeveloper()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInDeveloper()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Google Sign In (Global Publish)</span>
              </button>
            )}
          </section>

          {/* Telegram Promposal Alert Section */}
          <section className="rounded-xl bg-emerald-950/25 border border-emerald-500/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-emerald-300" />
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Telegram Bot Alert (When She Presses YES / ABSOLUTELY YES)
                </span>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.telegram?.enabled)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      telegram: {
                        ...(draft.telegram || { chatId: '', endpointUrl: '/api/telegram' }),
                        enabled: e.target.checked,
                      },
                    })
                  }
                  className="accent-emerald-400 w-4 h-4 cursor-pointer"
                />
                <span>Enabled</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-slate-300">
                  Telegram User ID or Group Chat ID
                </label>
                <input
                  type="text"
                  value={draft.telegram?.chatId || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      telegram: {
                        ...(draft.telegram || { enabled: true, endpointUrl: '/api/telegram' }),
                        chatId: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 123456789 or -1001234567890"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-slate-300">
                  Server Relay Path (default: /api/telegram)
                </label>
                <input
                  type="text"
                  value={draft.telegram?.endpointUrl || '/api/telegram'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      telegram: {
                        ...(draft.telegram || { enabled: true, chatId: '' }),
                        endpointUrl: e.target.value,
                      },
                    })
                  }
                  placeholder="/api/telegram"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-sky-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-400">
                Bot token stays secret in Cloudflare Pages Env Vars (<code>TELEGRAM_BOT_TOKEN</code>
                ), never exposed in browser code.
              </p>
              <button
                type="button"
                disabled={testingTg}
                onClick={() => void handleTestTelegram()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testingTg ? 'Sending...' : 'Send Test Alert'}</span>
              </button>
            </div>
            {tgFeedback && (
              <div
                className={`text-xs font-medium ${
                  tgFeedback.ok ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {tgFeedback.text}
              </div>
            )}
          </section>

          {/* Quick Stage Tester (Hidden Unlock All lives safely here!) */}
          <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Secret Tester Controls
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onToggleUnlockAll();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  unlockAll
                    ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{unlockAll ? 'All 6 Games Unlocked' : 'Unlock All Games (Dev Only)'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {([1, 2, 3, 4, 5, 6] as ChapterId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onJumpToChapter(id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-sky-300 border border-slate-700 cursor-pointer"
                >
                  Jump Stage {id}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onJumpToFinale();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-xs text-rose-200 border border-rose-700 cursor-pointer"
              >
                Jump Finale
              </button>
            </div>
          </section>

          {/* Game 1 */}
          <section className="space-y-2">
            <label className="block text-xs font-semibold text-sky-300 uppercase tracking-wider">
              Stage 1 · Space Shooter (Level 3 Word Reveal)
            </label>
            <input
              type="text"
              value={draft.game1.fullLine}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  game1: { ...draft.game1, fullLine: e.target.value },
                })
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
          </section>

          {/* Game 3 */}
          <section className="space-y-2.5">
            <label className="block text-xs font-semibold text-emerald-300 uppercase tracking-wider">
              Stage 3 · Pokémon Clues &amp; Code Hint
            </label>
            {draft.game3.pokemonClues.map((clue, idx) => (
              <div
                key={clue.name}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800"
              >
                <input
                  type="text"
                  value={clue.highlightWord}
                  onChange={(e) => {
                    const nextClues = [...draft.game3.pokemonClues];
                    nextClues[idx] = { ...clue, highlightWord: e.target.value };
                    setDraft({
                      ...draft,
                      game3: { ...draft.game3, pokemonClues: nextClues },
                    });
                  }}
                  className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-amber-300 font-semibold text-xs"
                />
                <input
                  type="text"
                  value={clue.description}
                  onChange={(e) => {
                    const nextClues = [...draft.game3.pokemonClues];
                    nextClues[idx] = { ...clue, description: e.target.value };
                    setDraft({
                      ...draft,
                      game3: { ...draft.game3, pokemonClues: nextClues },
                    });
                  }}
                  className="sm:col-span-2 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white text-xs"
                />
              </div>
            ))}
            <input
              type="text"
              value={draft.game3.endHint}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  game3: { ...draft.game3, endHint: e.target.value },
                })
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-amber-200 text-xs"
            />
          </section>

          {/* Game 5 Tetris */}
          <section className="space-y-2">
            <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider">
              Stage 5 · Tetris Promposal Banner Words (Bottom → Top)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={draft.game5.gridLines.bottom}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    game5: {
                      ...draft.game5,
                      gridLines: { ...draft.game5.gridLines, bottom: e.target.value },
                    },
                  })
                }
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white text-xs"
              />
              <input
                type="text"
                value={draft.game5.gridLines.middle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    game5: {
                      ...draft.game5,
                      gridLines: { ...draft.game5.gridLines, middle: e.target.value },
                    },
                  })
                }
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white text-xs"
              />
              <input
                type="text"
                value={draft.game5.gridLines.top}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    game5: {
                      ...draft.game5,
                      gridLines: { ...draft.game5.gridLines, top: e.target.value },
                    },
                  })
                }
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white text-xs"
              />
            </div>
          </section>

          {/* FINALE: Unlimited Words, Links, and QR Images */}
          <section className="rounded-xl bg-slate-950/75 border border-rose-500/30 p-4 space-y-4">
            <div className="text-xs font-semibold text-rose-300 uppercase tracking-wider">
              Finale Letter · Unlimited Words, Links &amp; QR Images
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300">Main Question Headline</label>
              <input
                type="text"
                value={draft.finale.promptQuestion}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    finale: { ...draft.finale, promptQuestion: e.target.value },
                  })
                }
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300">
                Full Personal Letter / Extra Message (add as many words &amp; paragraphs as you want!)
              </label>
              <textarea
                rows={4}
                value={draft.finale.extraMessage}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    finale: { ...draft.finale, extraMessage: e.target.value },
                  })
                }
                placeholder="Write as much as you want here..."
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-rose-300">
                Secret Puspin 10-Pet Easter Egg Love Note (Unlocked on Title Screen!)
              </label>
              <textarea
                rows={3}
                value={draft.finale.catEasterEggNote || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    finale: { ...draft.finale, catEasterEggNote: e.target.value },
                  })
                }
                placeholder="Secret sweet note when she pets the Puspins 10 times..."
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-rose-100 text-xs leading-relaxed"
              />
            </div>

            {/* Custom Links */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-sky-300 font-medium">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Finale Links ({draft.finale.links.length})</span>
                </span>
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-950 border border-sky-700 text-sky-200 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Link</span>
                </button>
              </div>
              {draft.finale.links.map((lnk, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
                >
                  <input
                    type="text"
                    value={lnk.label}
                    onChange={(e) => {
                      const next = [...draft.finale.links];
                      next[idx] = { ...lnk, label: e.target.value };
                      setDraft({ ...draft, finale: { ...draft.finale, links: next } });
                    }}
                    placeholder="Button text"
                    className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="url"
                    value={lnk.url}
                    onChange={(e) => {
                      const next = [...draft.finale.links];
                      next[idx] = { ...lnk, url: e.target.value };
                      setDraft({ ...draft, finale: { ...draft.finale, links: next } });
                    }}
                    placeholder="https://..."
                    className="flex-[1.3] rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-sky-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.finale.links.filter((_, i) => i !== idx);
                      setDraft({ ...draft, finale: { ...draft.finale, links: next } });
                    }}
                    className="p-1.5 rounded-lg bg-rose-950/80 text-rose-300 hover:bg-rose-900 cursor-pointer self-end sm:self-center"
                    aria-label="Remove link"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Custom QR Images */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QR Code Images ({draft.finale.qrImages.length})</span>
                </span>
                <button
                  type="button"
                  onClick={handleAddQr}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950 border border-amber-700 text-amber-200 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add QR Image</span>
                </button>
              </div>
              {draft.finale.qrImages.map((qr, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2"
                >
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={qr.caption}
                      onChange={(e) => {
                        const next = [...draft.finale.qrImages];
                        next[idx] = { ...qr, caption: e.target.value };
                        setDraft({ ...draft, finale: { ...draft.finale, qrImages: next } });
                      }}
                      placeholder="Caption (e.g. Scan for surprise!)"
                      className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={qr.imageUrl.startsWith('data:') ? '(Uploaded QR Image)' : qr.imageUrl}
                      onChange={(e) => {
                        const next = [...draft.finale.qrImages];
                        next[idx] = { ...qr, imageUrl: e.target.value };
                        setDraft({ ...draft, finale: { ...draft.finale, qrImages: next } });
                      }}
                      placeholder="Paste QR image URL or upload file →"
                      className="flex-[1.3] rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-amber-200"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload QR Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleQrFileUpload(idx, e.target.files?.[0] || null)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.finale.qrImages.filter((_, i) => i !== idx);
                        setDraft({ ...draft, finale: { ...draft.finale, qrImages: next } });
                      }}
                      className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-slate-950 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onResetConfig();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Local Defaults</span>
          </button>

          <div className="flex items-center gap-3">
            {statusMsg && (
              <span
                className={`text-xs font-medium ${
                  statusMsg.ok ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {statusMsg.text}
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-pixel text-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : user ? 'Save & Publish Globally' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
