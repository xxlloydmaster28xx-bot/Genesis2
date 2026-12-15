import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';

interface Game3Props {
  config: LetterConfig;
  onAddScore: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

const MAP_W = 9;
const MAP_H = 7;

const OVERWORLD_MAP: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 2, 0, 0, 0, 2, 2, 1],
  [1, 2, 0, 0, 3, 0, 0, 2, 1],
  [1, 0, 0, 1, 0, 1, 0, 0, 1],
  [1, 0, 2, 2, 0, 2, 2, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const ENCOUNTER_SPOTS = [
  { x: 1, y: 1, index: 0 }, // Ivysaur ("I")
  { x: 7, y: 1, index: 1 }, // Mewtwo ("MISS")
  { x: 5, y: 4, index: 2 }, // Yveltal ("YOU")
];

const PikachuPlayerSprite: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 24 24" className={`pixelated ${className}`} aria-label="Pikachu">
    <rect x="6" y="2" width="3" height="2" fill="#0f172a" />
    <rect x="7" y="4" width="2" height="3" fill="#facc15" />
    <rect x="15" y="2" width="3" height="2" fill="#0f172a" />
    <rect x="15" y="4" width="2" height="3" fill="#facc15" />
    <rect x="7" y="6" width="10" height="7" fill="#facc15" />
    <rect x="6" y="13" width="12" height="7" fill="#facc15" />
    <rect x="18" y="13" width="3" height="3" fill="#eab308" />
    <rect x="19" y="10" width="3" height="3" fill="#facc15" />
    <rect x="17" y="16" width="2" height="2" fill="#a16207" />
    <rect x="9" y="8" width="2" height="2" fill="#0f172a" />
    <rect x="13" y="8" width="2" height="2" fill="#0f172a" />
    <rect x="7" y="10" width="2" height="2" fill="#ef4444" />
    <rect x="15" y="10" width="2" height="2" fill="#ef4444" />
    <rect x="7" y="20" width="3" height="2" fill="#ca8a04" />
    <rect x="14" y="20" width="3" height="2" fill="#ca8a04" />
  </svg>
);

const PokemonPixelSprite: React.FC<{ index: number; stunned?: boolean }> = ({
  index,
  stunned = false,
}) => {
  const cls = `w-20 h-20 pixelated transition-transform duration-150 ${
    stunned ? 'opacity-70 translate-y-1' : ''
  }`;
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-label="Ivysaur">
        <rect x="9" y="2" width="6" height="5" fill="#ec4899" />
        <rect x="10" y="1" width="4" height="2" fill="#f9a8d4" />
        <rect x="6" y="6" width="4" height="3" fill="#15803d" />
        <rect x="14" y="6" width="4" height="3" fill="#15803d" />
        <rect x="8" y="7" width="8" height="3" fill="#22c55e" />
        <rect x="6" y="10" width="12" height="8" fill="#2dd4bf" />
        <rect x="4" y="11" width="5" height="6" fill="#2dd4bf" />
        <rect x="5" y="9" width="2" height="2" fill="#2dd4bf" />
        <rect x="6" y="12" width="2" height="2" fill="#dc2626" />
        <rect x="13" y="12" width="3" height="3" fill="#0f766e" />
        <rect x="6" y="18" width="3" height="3" fill="#0d9488" />
        <rect x="14" y="18" width="3" height="3" fill="#0d9488" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-label="Mewtwo">
        <rect x="8" y="2" width="2" height="3" fill="#e2e8f0" />
        <rect x="14" y="2" width="2" height="3" fill="#e2e8f0" />
        <rect x="9" y="4" width="6" height="5" fill="#f1f5f9" />
        <rect x="10" y="6" width="2" height="2" fill="#a855f7" />
        <rect x="13" y="6" width="2" height="2" fill="#a855f7" />
        <rect x="10" y="9" width="4" height="6" fill="#e2e8f0" />
        <rect x="7" y="10" width="3" height="2" fill="#f1f5f9" />
        <rect x="14" y="10" width="3" height="2" fill="#f1f5f9" />
        <rect x="9" y="14" width="6" height="4" fill="#9333ea" />
        <rect x="15" y="15" width="4" height="3" fill="#a855f7" />
        <rect x="18" y="12" width="3" height="4" fill="#a855f7" />
        <rect x="9" y="18" width="2" height="4" fill="#e2e8f0" />
        <rect x="13" y="18" width="2" height="4" fill="#e2e8f0" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={cls} aria-label="Yveltal">
      <rect x="2" y="4" width="6" height="4" fill="#dc2626" />
      <rect x="4" y="8" width="5" height="4" fill="#991b1b" />
      <rect x="16" y="4" width="6" height="4" fill="#dc2626" />
      <rect x="15" y="8" width="5" height="4" fill="#991b1b" />
      <rect x="1" y="3" width="3" height="2" fill="#0f172a" />
      <rect x="20" y="3" width="3" height="2" fill="#0f172a" />
      <rect x="9" y="6" width="6" height="4" fill="#0f172a" />
      <rect x="8" y="9" width="8" height="3" fill="#f8fafc" />
      <rect x="10" y="7" width="1" height="2" fill="#38bdf8" />
      <rect x="13" y="7" width="1" height="2" fill="#38bdf8" />
      <rect x="9" y="12" width="6" height="6" fill="#b91c1c" />
      <rect x="10" y="18" width="4" height="4" fill="#0f172a" />
    </svg>
  );
};

export const Game3PokemonWorld: React.FC<Game3Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const clues = config.game3.pokemonClues;
  const [playerPos, setPlayerPos] = useState({ x: 4, y: 5 });
  const [collected, setCollected] = useState<Set<number>>(() => new Set());
  const [activeEncounter, setActiveEncounter] = useState<number | null>(null);
  const [wildHp, setWildHp] = useState<number>(100);
  const [pikachuHp, setPikachuHp] = useState<number>(100);
  const [battleLog, setBattleLog] = useState('');
  const [justCaughtIdx, setJustCaughtIdx] = useState<number | null>(null);
  const [dialogue, setDialogue] = useState<string>(config.game3.loreIntro);

  const wildHpRef = useRef(100);
  wildHpRef.current = wildHp;
  const zeroReachedAtRef = useRef<number>(0);

  const allFound = collected.size === clues.length;

  // Quick wild Pokémon HP regeneration! You MUST drop HP to 0 and throw Poké Ball quickly!
  useEffect(() => {
    if (activeEncounter === null || justCaughtIdx !== null) return;
    const pokeName = clues[activeEncounter]?.name || 'POKéMON';
    const interval = window.setInterval(() => {
      const cur = wildHpRef.current;
      if (cur === 0) {
        // Give a ~2.6s window at 0 HP before it wakes up & heals!
        if (performance.now() - zeroReachedAtRef.current > 2600) {
          setWildHp(28);
          setBattleLog(`${pokeName} shook it off & regained 28% HP! Knock it back to 0%!`);
          sound.playFlip();
        }
      } else if (cur < 100) {
        const healed = Math.min(100, cur + 10);
        setWildHp(healed);
        setBattleLog(`Wild ${pokeName} used RECOVER! HP rose to ${healed}%!`);
      }
    }, 1050);

    return () => window.clearInterval(interval);
  }, [activeEncounter, justCaughtIdx, clues]);

  const startBattle = (idx: number) => {
    sound.playMatch();
    setActiveEncounter(idx);
    setWildHp(100);
    setPikachuHp(100);
    setJustCaughtIdx(null);
    setBattleLog(
      `Wild ${clues[idx].name} appeared! Drop its HP to 0% before it heals, then throw a Poké Ball!`
    );
  };

  const tryMove = (dx: number, dy: number) => {
    if (activeEncounter !== null || allFound) return;
    const nx = playerPos.x + dx;
    const ny = playerPos.y + dy;
    if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) return;
    const tile = OVERWORLD_MAP[ny][nx];
    if (tile === 1) {
      sound.playClick();
      return;
    }

    sound.playFlip();
    setPlayerPos({ x: nx, y: ny });

    if (tile === 3) {
      setDialogue('ROWLET: Hoo! Drop wild Pokémon HP all the way to 0% to catch them!');
      return;
    }

    const spot = ENCOUNTER_SPOTS.find((s) => s.x === nx && s.y === ny);
    if (spot && !collected.has(spot.index)) {
      startBattle(spot.index);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        tryMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        tryMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        tryMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        tryMove(1, 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleAttack = (moveName: 'THUNDERBOLT' | 'QUICK ATTACK') => {
    if (activeEncounter === null || justCaughtIdx !== null) return;
    sound.playLaser();
    const isCrit = Math.random() < 0.25;
    const baseDmg = moveName === 'THUNDERBOLT' ? 38 : 24;
    const dmg = isCrit ? baseDmg + 14 : baseDmg;
    const nextWildHp = Math.max(0, wildHp - dmg);
    if (nextWildHp === 0) {
      zeroReachedAtRef.current = performance.now();
    }
    setWildHp(nextWildHp);
    setPikachuHp((hp) => Math.max(25, hp - 7));
    if (nextWildHp === 0) {
      setBattleLog(
        `CRITICAL! ${clues[activeEncounter].name} is at 0% HP! Throw the POKÉ BALL NOW!`
      );
    } else {
      setBattleLog(
        `PIKACHU used ${moveName}${isCrit ? ' (CRIT!)' : ''}! ${clues[activeEncounter].name} is at ${nextWildHp}% HP!`
      );
    }
  };

  const handleThrowPokeball = () => {
    if (activeEncounter === null || justCaughtIdx !== null) return;
    sound.playFlip();

    if (wildHp <= 0) {
      const idx = activeEncounter;
      const next = new Set(collected);
      next.add(idx);
      setCollected(next);
      setJustCaughtIdx(idx);
      onAddScore(450);
      if (next.size === clues.length) {
        sound.playVictory();
      } else {
        sound.playCatch();
      }
      setBattleLog(`Gotcha! ${clues[idx].name} was caught! Pokédex entry unlocked!`);
    } else {
      sound.playHurt();
      setBattleLog(
        `${clues[activeEncounter].name} broke free (${wildHp}% HP left)! Bring it to 0% HP first!`
      );
    }
  };

  const handleCloseCaughtCard = () => {
    if (justCaughtIdx === null) return;
    const clue = clues[justCaughtIdx];
    setDialogue(`Caught ${clue.name}! Clue recorded: "${clue.highlightWord}"`);
    setActiveEncounter(null);
    setJustCaughtIdx(null);
  };

  const handleReset = () => {
    sound.playClick();
    setPlayerPos({ x: 4, y: 5 });
    setCollected(new Set());
    setActiveEncounter(null);
    setJustCaughtIdx(null);
    setDialogue(config.game3.loreIntro);
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col items-center justify-between px-4 py-4 max-w-4xl mx-auto">
      <header className="w-full flex items-center justify-between gap-4 pr-14 sm:pr-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 hover:text-white py-1.5 px-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Stages</span>
        </button>

        <div className="font-pixel text-[10px] sm:text-xs text-emerald-300">
          STAGE 3 · POKÉMON WORLD
        </div>

        <div className="font-mono-hud text-xs text-amber-300 font-bold">
          CAUGHT {collected.size}/3
        </div>
      </header>

      <div className="w-full max-w-[460px] mt-2 rounded-xl bg-slate-950/90 border border-emerald-500/40 px-4 py-2.5 flex items-center justify-center gap-4">
        {clues.map((c, idx) => (
          <div key={c.name} className="flex items-center gap-1.5">
            <span
              className={`font-pixel text-xs sm:text-sm ${
                collected.has(idx) ? 'text-amber-300' : 'text-slate-700'
              }`}
            >
              {collected.has(idx) ? c.highlightWord : '????'}
            </span>
            {idx < clues.length - 1 && <span className="text-slate-600">,</span>}
          </div>
        ))}
      </div>

      {/* OG Game Boy Handheld Screen */}
      <main className="my-3 w-full max-w-[460px] rounded-3xl bg-slate-800 border-4 border-slate-600 p-3 sm:p-4 shadow-[0_0_45px_rgba(139,172,15,0.22)]">
        <div className="relative rounded-xl bg-[#9bbc0f] border-4 border-[#0f380f] p-2 overflow-hidden text-[#0f380f]">
          <div className="grid grid-cols-9 gap-0.5 aspect-[9/7]">
            {OVERWORLD_MAP.map((row, y) =>
              row.map((tile, x) => {
                const isPlayer = playerPos.x === x && playerPos.y === y;
                const spot = ENCOUNTER_SPOTS.find((s) => s.x === x && s.y === y);
                const hasUnfound = spot && !collected.has(spot.index);

                return (
                  <button
                    key={`${x}-${y}`}
                    type="button"
                    onClick={() => {
                      if (Math.abs(x - playerPos.x) + Math.abs(y - playerPos.y) === 1) {
                        tryMove(x - playerPos.x, y - playerPos.y);
                      } else if (spot && !collected.has(spot.index) && activeEncounter === null) {
                        setPlayerPos({ x, y });
                        startBattle(spot.index);
                      }
                    }}
                    className={`relative flex items-center justify-center rounded-[2px] text-[10px] font-bold cursor-pointer ${
                      tile === 1 ? 'bg-[#0f380f]' : tile === 2 ? 'bg-[#306230]' : 'bg-[#8bac0f]'
                    }`}
                  >
                    {tile === 2 && !isPlayer && (
                      <span className={hasUnfound ? 'text-[#e0f8d0] animate-pulse' : 'text-[#0f380f]/60'}>
                        {hasUnfound ? '✦' : 'w'}
                      </span>
                    )}
                    {tile === 3 && !isPlayer && <span className="text-xs">🦉</span>}
                    {isPlayer && (
                      <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center">
                        <PikachuPlayerSprite className="w-6 h-6 sm:w-7 sm:h-7" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-2 rounded-md bg-[#e0f8d0] border-4 border-[#0f380f] p-2.5 min-h-[68px] flex items-center">
            <p className="font-pixel text-[9px] sm:text-[10px] leading-relaxed text-[#0f380f]">
              {dialogue}
            </p>
          </div>

          {/* Real Turn-Based Pokémon Battle Screen */}
          {activeEncounter !== null && (
            <div className="absolute inset-0 bg-[#e0f8d0] flex flex-col justify-between p-3 z-20 text-[#0f380f]">
              {/* Top: Wild Pokémon + 0..100 HP Bar */}
              <div className="flex items-start justify-between gap-2">
                <div className="rounded border-2 border-[#0f380f] bg-[#9bbc0f] p-2 w-48">
                  <div className="flex items-center justify-between font-pixel text-[8px] mb-1">
                    <span>{clues[activeEncounter].name}</span>
                    <span>{wildHp}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-[#0f380f] rounded-full p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        wildHp > 50 ? 'bg-emerald-400' : wildHp > 20 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${wildHp}%` }}
                    />
                  </div>
                  <div className="font-pixel text-[7px] mt-1 text-[#0f380f]">
                    {wildHp === 0 ? 'READY TO CATCH!' : 'HEALING QUICKLY!'}
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-[#9bbc0f]/60 border-2 border-[#0f380f]">
                  <PokemonPixelSprite index={activeEncounter} stunned={wildHp === 0} />
                </div>
              </div>

              {/* Bottom: Pikachu (Your Pokémon) */}
              <div className="flex items-end justify-between gap-2 my-1">
                <div className="p-1.5 rounded-lg bg-[#9bbc0f]/60 border-2 border-[#0f380f]">
                  <PikachuPlayerSprite className="w-16 h-16" />
                </div>
                <div className="rounded border-2 border-[#0f380f] bg-[#9bbc0f] p-2 w-44">
                  <div className="font-pixel text-[9px] mb-1">PIKACHU (YOU) Lv25</div>
                  <div className="w-full h-2.5 bg-[#0f380f] rounded-full p-0.5">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                      style={{ width: `${pikachuHp}%` }}
                    />
                  </div>
                </div>
              </div>

              {justCaughtIdx === null ? (
                <div className="rounded border-4 border-[#0f380f] bg-[#9bbc0f] p-2 space-y-2">
                  <p className="font-pixel text-[8px] sm:text-[9px] leading-relaxed text-[#0f380f]">
                    {battleLog}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAttack('THUNDERBOLT')}
                      className="py-2 px-1 rounded bg-[#0f380f] hover:bg-[#306230] text-[#e0f8d0] font-pixel text-[8px] cursor-pointer"
                    >
                      THUNDERBOLT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAttack('QUICK ATTACK')}
                      className="py-2 px-1 rounded bg-[#306230] hover:bg-[#0f380f] text-[#e0f8d0] font-pixel text-[8px] cursor-pointer"
                    >
                      QUICK ATK
                    </button>
                    <button
                      type="button"
                      onClick={handleThrowPokeball}
                      className={`py-2 px-1 rounded text-white font-pixel text-[8px] cursor-pointer ${
                        wildHp === 0
                          ? 'bg-rose-600 hover:bg-rose-500 animate-pulse ring-2 ring-yellow-300'
                          : 'bg-rose-900/75 hover:bg-rose-800'
                      }`}
                    >
                      POKÉ BALL
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded border-4 border-[#0f380f] bg-[#9bbc0f] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-[9px]">
                      {clues[justCaughtIdx].name} CAUGHT!
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0f380f] text-[#fef08a] font-pixel text-[9px]">
                      CLUE: "{clues[justCaughtIdx].highlightWord}"
                    </span>
                  </div>
                  <p className="font-pixel text-[8px] sm:text-[9px] leading-relaxed">
                    {clues[justCaughtIdx].description}
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseCaughtCard}
                    className="w-full py-2 rounded bg-[#0f380f] text-[#e0f8d0] font-pixel text-[9px] cursor-pointer"
                  >
                    CONTINUE
                  </button>
                </div>
              )}
            </div>
          )}

          {/* All 3 Caught + "psst, did u see the code" */}
          {allFound && (
            <div className="absolute inset-0 bg-[#0f380f]/95 text-[#e0f8d0] flex flex-col items-center justify-center p-5 text-center z-30">
              <Sparkles className="w-8 h-8 text-[#9bbc0f] mb-2" />
              <div className="font-pixel text-[10px] text-[#9bbc0f] mb-2">
                ALL 3 POKÉMON CAUGHT!
              </div>
              <p className="font-pixel text-base sm:text-lg text-white mb-4">
                "{clues.map((c) => c.highlightWord).join(', ')}"
              </p>

              <div className="rounded-lg bg-[#306230] border-2 border-[#9bbc0f] px-4 py-3 mb-5 max-w-xs">
                <p className="font-pixel text-[10px] sm:text-xs text-[#fef08a] leading-relaxed">
                  {config.game3.endHint}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    sound.playInsertCoin();
                    onComplete();
                  }}
                  className="px-5 py-3 rounded-lg bg-[#9bbc0f] hover:bg-[#b5d624] text-[#0f380f] font-pixel text-[10px] sm:text-xs cursor-pointer"
                >
                  Next: Peach&apos;s Run →
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-lg bg-[#306230] text-[#e0f8d0] text-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <div className="w-full max-w-[460px] flex flex-col items-center gap-2">
        <div className="grid grid-cols-3 gap-1.5 w-36 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => tryMove(0, -1)}
            className="py-2.5 rounded-lg bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Up"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => tryMove(-1, 0)}
            className="py-2.5 rounded-lg bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Left"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => tryMove(0, 1)}
            className="py-2.5 rounded-lg bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Down"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => tryMove(1, 0)}
            className="py-2.5 rounded-lg bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Right"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <p className="text-center text-xs text-slate-400">
          Drop wild Pokémon to 0% HP before they recover, then catch with a Poké Ball!
        </p>
      </div>
    </div>
  );
};
