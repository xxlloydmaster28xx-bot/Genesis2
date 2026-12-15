import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Play } from 'lucide-react';
import { ChapterId, LetterConfig } from '../config/letterConfig';
import { sound } from '../utils/sound';
import { SpriteKey } from '../utils/sprites';
import { CutoutSprite } from './CutoutSprite';
import { ChapterCoverArt } from './PixelArtDecor';

interface CarouselScreenProps {
  config: LetterConfig;
  completedChapters: Set<ChapterId>;
  unlockAll: boolean;
  onSelectChapter: (id: ChapterId) => void;
  onBackToStart: () => void;
  onOpenFinale: () => void;
  onSecretDevOpen: () => void;
}

interface GameCardMeta {
  id: ChapterId;
  title: string;
  subtitle: string;
  description: string;
  mascot: SpriteKey;
  accent: string;
}

export const CarouselScreen: React.FC<CarouselScreenProps> = ({
  config,
  completedChapters,
  unlockAll,
  onSelectChapter,
  onBackToStart,
  onOpenFinale,
  onSecretDevOpen,
}) => {
  const games: GameCardMeta[] = [
    {
      id: 1,
      title: config.game1.title,
      subtitle: config.game1.subtitle,
      description: config.game1.description,
      mascot: 'cockatielBird',
      accent: 'border-sky-400 shadow-[0_0_28px_rgba(56,189,248,0.35)]',
    },
    {
      id: 2,
      title: config.game2.title,
      subtitle: config.game2.subtitle,
      description: config.game2.description,
      mascot: 'nanaMain',
      accent: 'border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.35)]',
    },
    {
      id: 3,
      title: config.game3.title,
      subtitle: config.game3.subtitle,
      description: config.game3.description,
      mascot: 'puspinCat',
      accent: 'border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.35)]',
    },
    {
      id: 4,
      title: config.game4.title,
      subtitle: config.game4.subtitle,
      description: config.game4.description,
      mascot: 'nanaAlt',
      accent: 'border-rose-400 shadow-[0_0_28px_rgba(244,63,94,0.35)]',
    },
    {
      id: 5,
      title: config.game5.title,
      subtitle: config.game5.subtitle,
      description: config.game5.description,
      mascot: 'cockatielBird',
      accent: 'border-purple-400 shadow-[0_0_28px_rgba(192,132,252,0.35)]',
    },
    {
      id: 6,
      title: config.game6.title,
      subtitle: config.game6.subtitle,
      description: config.game6.description,
      mascot: 'nanaMain',
      accent: 'border-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.35)]',
    },
  ];

  const [focusedIndex, setFocusedIndex] = useState<number>(() => {
    for (let i = 0; i < games.length; i++) {
      if (!completedChapters.has(games[i].id)) return i;
    }
    return 0;
  });

  const secretTapRef = useRef(0);
  const secretTimerRef = useRef<number | null>(null);
  const handleSecretTap = () => {
    secretTapRef.current += 1;
    if (secretTimerRef.current) window.clearTimeout(secretTimerRef.current);
    secretTimerRef.current = window.setTimeout(() => {
      secretTapRef.current = 0;
    }, 1800);
    if (secretTapRef.current >= 5) {
      secretTapRef.current = 0;
      sound.playVictory();
      onSecretDevOpen();
    }
  };

  const isGameUnlocked = (id: ChapterId) => {
    if (unlockAll || id === 1) return true;
    return completedChapters.has((id - 1) as ChapterId);
  };

  const allCompleted = games.every((g) => completedChapters.has(g.id));
  const focused = games[focusedIndex];
  const focusedUnlocked = isGameUnlocked(focused.id);
  const focusedDone = completedChapters.has(focused.id);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sound.playClick();
        setFocusedIndex((prev) => (prev + 1) % games.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sound.playClick();
        setFocusedIndex((prev) => (prev - 1 + games.length) % games.length);
      } else if (e.key === 'Enter') {
        const g = games[focusedIndex];
        if (isGameUnlocked(g.id)) {
          sound.playInsertCoin();
          onSelectChapter(g.id);
        } else {
          sound.playHurt();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleCardClick = (idx: number) => {
    const g = games[idx];
    if (focusedIndex !== idx) {
      sound.playClick();
      setFocusedIndex(idx);
      return;
    }
    if (isGameUnlocked(g.id)) {
      sound.playInsertCoin();
      onSelectChapter(g.id);
    } else {
      sound.playHurt();
    }
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between px-4 sm:px-8 lg:px-14 py-6 max-w-6xl mx-auto">
      {/* Top Bar — Clean without spoiler/teaser strip */}
      <header className="flex items-center justify-between gap-4 pr-14 sm:pr-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onBackToStart();
          }}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 hover:text-white transition-colors cursor-pointer py-1.5 px-3 rounded-lg bg-slate-900/70 border border-slate-700/70 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Title Screen</span>
        </button>

        <button
          type="button"
          onClick={handleSecretTap}
          className="font-pixel text-[10px] sm:text-xs text-amber-300 tracking-wide whitespace-nowrap bg-transparent border-0 p-0 cursor-default select-none"
        >
          THE LETTER · {completedChapters.size}/6 CLEAR
        </button>
      </header>

      {/* Console-Style Horizontal 6-Game Carousel */}
      <main className="my-auto py-6 flex flex-col gap-7">
        <div
          className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 pt-2 px-1 snap-x"
          role="listbox"
          aria-label="Playable Letter Mini-Games"
        >
          {games.map((g, idx) => {
            const isSelected = idx === focusedIndex;
            const unlocked = isGameUnlocked(g.id);
            const done = completedChapters.has(g.id);

            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleCardClick(idx)}
                className={`group relative snap-center shrink-0 w-44 sm:w-48 md:w-52 text-left rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isSelected
                    ? `scale-[1.03] border-2 bg-slate-900 ${g.accent}`
                    : 'border border-slate-800 bg-slate-900/65 opacity-80 hover:opacity-100 hover:border-slate-600'
                }`}
              >
                <div className="relative w-full aspect-[4/3] bg-slate-950 overflow-hidden">
                  <ChapterCoverArt chapterId={g.id} />

                  <div className="absolute bottom-1.5 right-1.5 w-11 h-11 pointer-events-none">
                    <CutoutSprite
                      sprite={g.mascot}
                      config={config}
                      alt={g.title}
                      className="w-full h-full"
                    />
                  </div>

                  {!unlocked && (
                    <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[1px] flex items-center justify-center">
                      <div className="flex items-center gap-1.5 text-slate-300 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </div>
                    </div>
                  )}

                  {done && (
                    <div className="absolute top-2 left-2 px-2 py-1 rounded bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-[10px] font-pixel">
                      CLEAR
                    </div>
                  )}
                </div>

                <div className="p-3.5">
                  <div className="text-[11px] text-slate-400 font-medium mb-0.5">
                    Stage {g.id}
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white truncate">
                    {g.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Focused Game Detail Panel — No spoiler/reward teaser */}
        <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 sm:p-7 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-amber-300/90 font-medium">{focused.subtitle}</div>
            <h1 className="font-pixel text-lg sm:text-2xl text-white leading-snug">
              {focused.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {focused.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={!focusedUnlocked}
              onClick={() => {
                if (focusedUnlocked) {
                  sound.playInsertCoin();
                  onSelectChapter(focused.id);
                }
              }}
              className={`inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl font-pixel text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                focusedUnlocked
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.4)] active:translate-y-0.5'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{focusedDone ? 'Play Again' : `Play Stage ${focused.id}`}</span>
            </button>

            {allCompleted && (
              <button
                type="button"
                onClick={() => {
                  sound.playVictory();
                  onOpenFinale();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl font-pixel text-xs sm:text-sm bg-rose-500 hover:bg-rose-400 text-white shadow-[0_0_24px_rgba(244,63,94,0.45)] transition-all cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Open Full Letter</span>
              </button>
            )}
          </div>
        </section>
      </main>

      <footer className="flex items-center justify-between gap-4 text-xs text-slate-500 pt-2">
        <span>Use Arrow keys or tap a stage card to select</span>
        <span>6 Arcade Stages</span>
      </footer>
    </div>
  );
};
