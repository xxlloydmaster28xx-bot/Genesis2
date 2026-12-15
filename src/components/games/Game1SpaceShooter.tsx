import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Crosshair, RotateCcw, Sparkles } from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';

interface Game1Props {
  config: LetterConfig;
  onAddScore?: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
}

interface Asteroid {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  isEnemyShip: boolean;
  hp: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingWord {
  word: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  progress: number;
}

const CANVAS_W = 420;
const CANVAS_H = 500;
const LVL1_TARGET = 10;
const LVL2_TARGET = 12;

export const Game1SpaceShooter: React.FC<Game1Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const words = config.game1.words;
  const lvl3Target = Math.max(8, words.length * 3);
  const onAddScoreRef = useRef(onAddScore);
  onAddScoreRef.current = onAddScore;

  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [waveKills, setWaveKills] = useState(0);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>('LEVEL 1 · ASTEROID BELT');
  const [isDone, setIsDone] = useState(false);

  const keysRef = useRef<{ left: boolean; right: boolean; fire: boolean }>({
    left: false,
    right: false,
    fire: false,
  });
  const pointerXRef = useRef<number | null>(null);
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        keysRef.current.fire = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        keysRef.current.fire = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let shipX = CANVAS_W / 2;
    const shipY = CANVAS_H - 46;
    let lastShot = 0;
    let lastSpawn = 0;
    let currentLevel: 1 | 2 | 3 = 1;
    let killsInLevel = 0;
    let wordsUnlocked = 0;
    let finished = false;
    let finishTimer = 0;

    setBannerText('LEVEL 1 · ASTEROID BELT');
    const bannerTimeout = window.setTimeout(() => setBannerText(null), 1400);

    const bullets: Bullet[] = [];
    const asteroids: Asteroid[] = [];
    const particles: Particle[] = [];
    const floatingWords: FloatingWord[] = [];

    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      s: Math.random() < 0.3 ? 2 : 1.5,
      sp: 0.7 + Math.random() * 1.4,
    }));

    const spawnAsteroid = (lvl: 1 | 2 | 3) => {
      const isShip = lvl >= 2 && Math.random() < (lvl === 3 ? 0.38 : 0.32);
      const speedMult = lvl === 1 ? 1.05 : lvl === 2 ? 1.28 : 1.45;
      asteroids.push({
        x: 34 + Math.random() * (CANVAS_W - 68),
        y: -26,
        radius: isShip ? 16 : 17 + Math.random() * 6,
        vx: (Math.random() - 0.5) * (lvl === 1 ? 1.0 : 1.75),
        vy: (1.1 + Math.random() * 0.85) * speedMult,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.05,
        isEnemyShip: isShip,
        hp: lvl >= 2 && isShip ? 2 : 1,
      });
    };

    spawnAsteroid(1);
    asteroids[0].y = 65;
    spawnAsteroid(1);
    asteroids[1].y = 125;

    const drawFighterJet = (x: number, y: number, time: number) => {
      const p = 3;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));

      const flameH = Math.sin(time * 0.04) > 0 ? 3 : 2;
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(-p, 5 * p, 2 * p, flameH * p);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-p * 0.5, 5 * p, p, (flameH - 1) * p);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-6 * p, 1 * p, 12 * p, 2 * p);
      ctx.fillRect(-7 * p, 2 * p, 14 * p, 2 * p);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-7 * p, 1 * p, p, 3 * p);
      ctx.fillRect(6 * p, 1 * p, p, 3 * p);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-2 * p, -4 * p, 4 * p, 9 * p);
      ctx.fillRect(-1 * p, -7 * p, 2 * p, 3 * p);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-1 * p, -3 * p, 2 * p, 3 * p);
      ctx.restore();
    };

    const drawAsteroid = (a: Asteroid) => {
      ctx.save();
      ctx.translate(Math.round(a.x), Math.round(a.y));
      if (a.isEnemyShip) {
        ctx.fillStyle = a.hp > 1 ? '#ec4899' : '#ef4444';
        ctx.fillRect(-12, -8, 24, 10);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(-6, -12, 12, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-8, -4, 4, 4);
        ctx.fillRect(4, -4, 4, 4);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-14, 0, 6, 6);
        ctx.fillRect(8, 0, 6, 6);
      } else {
        ctx.rotate(a.rot);
        const r = a.radius;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4);
        ctx.fillRect(-r * 0.6, -r * 0.95, r * 1.2, r * 1.9);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-r * 0.65, -r * 0.65, r * 0.9, r * 0.8);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-r * 0.25, -r * 0.2, r * 0.45, r * 0.45);
        ctx.fillRect(r * 0.2, r * 0.15, r * 0.35, r * 0.35);
      }
      ctx.restore();
    };

    const loop = (time: number) => {
      ctx.fillStyle = '#060916';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.fillStyle = '#e2e8f0';
      for (const s of stars) {
        s.y += s.sp * (currentLevel === 3 ? 1.55 : currentLevel === 2 ? 1.25 : 1);
        if (s.y > CANVAS_H) {
          s.y = -2;
          s.x = Math.random() * CANVAS_W;
        }
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
      }

      if (pointerXRef.current !== null) {
        shipX += (pointerXRef.current - shipX) * 0.28;
      } else {
        if (keysRef.current.left) shipX -= 5.6;
        if (keysRef.current.right) shipX += 5.6;
      }
      shipX = Math.max(26, Math.min(CANVAS_W - 26, shipX));

      // Twin plasma bolts in Level 3 for awesome progression!
      if (!finished && keysRef.current.fire && time - lastShot > 165) {
        lastShot = time;
        if (currentLevel === 3) {
          bullets.push({ x: shipX - 8, y: shipY - 20, vx: -0.35 });
          bullets.push({ x: shipX + 8, y: shipY - 20, vx: 0.35 });
        } else {
          bullets.push({ x: shipX, y: shipY - 22, vx: 0 });
        }
        sound.playLaser();
      }

      const spawnInterval = currentLevel === 1 ? 820 : currentLevel === 2 ? 700 : 620;
      const maxTargets = currentLevel === 1 ? 5 : 7;
      if (!finished && time - lastSpawn > spawnInterval && asteroids.length < maxTargets) {
        lastSpawn = time;
        spawnAsteroid(currentLevel);
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y -= 9.2;
        b.x += b.vx;
        if (b.y < -20) {
          bullets.splice(i, 1);
          continue;
        }
        ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        ctx.fillRect(Math.round(b.x - 4), Math.round(b.y - 10), 8, 18);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 8), 4, 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 6), 2, 10);
      }

      for (let i = asteroids.length - 1; i >= 0; i--) {
        const a = asteroids[i];
        a.x += a.vx;
        a.y += a.vy;
        a.rot += a.vRot;

        if (a.x < 24 || a.x > CANVAS_W - 24) a.vx *= -1;
        if (a.y > CANVAS_H + 30) {
          asteroids.splice(i, 1);
          continue;
        }

        let hit = false;
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (dx * dx + dy * dy < (a.radius + 7) * (a.radius + 7)) {
            bullets.splice(j, 1);
            hit = true;
            break;
          }
        }

        if (hit) {
          a.hp -= 1;
          if (a.hp > 0) {
            sound.playClick();
            continue;
          }

          sound.playExplosion();
          for (let p = 0; p < 16; p++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 3.8;
            particles.push({
              x: a.x,
              y: a.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 0,
              maxLife: 22 + Math.random() * 14,
              color: ['#fb923c', '#facc15', '#f87171', '#ffffff'][p % 4],
              size: 3 + Math.floor(Math.random() * 3),
            });
          }

          setScore((s) => s + 200);
          onAddScoreRef.current?.(200);
          killsInLevel += 1;
          setWaveKills(killsInLevel);

          if (currentLevel === 1 && killsInLevel >= LVL1_TARGET) {
            currentLevel = 2;
            killsInLevel = 0;
            setLevel(2);
            setWaveKills(0);
            sound.playLineClear();
            setBannerText('LEVEL 2 · CRUISER SQUADRON');
            setTimeout(() => setBannerText(null), 1500);
          } else if (currentLevel === 2 && killsInLevel >= LVL2_TARGET) {
            currentLevel = 3;
            killsInLevel = 0;
            setLevel(3);
            setWaveKills(0);
            sound.playLineClear();
            setBannerText('LEVEL 3 · TWIN PLASMA + SIGNALS!');
            setTimeout(() => setBannerText(null), 1700);
          } else if (currentLevel === 3 && wordsUnlocked < words.length && killsInLevel % 3 === 0) {
            // Level 3 ONLY: every 3 targets cleared reveals the next word
            const word = words[wordsUnlocked];
            const slotX = 58 + (wordsUnlocked / Math.max(1, words.length - 1)) * (CANVAS_W - 116);
            floatingWords.push({
              word,
              x: a.x,
              y: a.y,
              targetX: slotX,
              targetY: 36,
              progress: 0,
            });
            wordsUnlocked += 1;
            setUnlockedCount(wordsUnlocked);

            if (wordsUnlocked >= words.length) {
              finished = true;
              finishTimer = time;
              onAddScoreRef.current?.(600);
              sound.playVictory();
            }
          }

          asteroids.splice(i, 1);
          continue;
        }

        drawAsteroid(a);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life += 1;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.globalAlpha = 1;
      }

      ctx.font = 'bold 13px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const fw of floatingWords) {
        if (fw.progress < 1) {
          fw.progress = Math.min(1, fw.progress + 0.032);
        }
        const ease = 1 - Math.pow(1 - fw.progress, 3);
        const cx = fw.x + (fw.targetX - fw.x) * ease;
        const cy = fw.y + (fw.targetY - fw.y) * ease;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(cx - 38, cy - 14, 76, 28);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 38, cy - 14, 76, 28);
        ctx.fillStyle = '#fde047';
        ctx.fillText(fw.word, cx, cy + 1);
      }

      drawFighterJet(shipX, shipY, time);

      if (finished && time - finishTimer > 1250) {
        setIsDone(true);
        return;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.clearTimeout(bannerTimeout);
    };
  }, [words, resetTick]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    pointerXRef.current = (e.clientX - rect.left) * scaleX;
    keysRef.current.fire = true;
  };

  const handleRestart = () => {
    sound.playClick();
    setLevel(1);
    setWaveKills(0);
    setUnlockedCount(0);
    setScore(0);
    setIsDone(false);
    setResetTick((t) => t + 1);
  };

  const levelTarget = level === 1 ? LVL1_TARGET : level === 2 ? LVL2_TARGET : lvl3Target;

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col items-center justify-between px-4 py-5 max-w-4xl mx-auto">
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

        <div className="text-center font-pixel text-[10px] sm:text-xs text-sky-300">
          STAGE 1 · WAVE {level}/3
        </div>

        <div className="font-mono-hud text-xs sm:text-sm text-amber-300 font-bold">
          SCORE {String(score).padStart(5, '0')}
        </div>
      </header>

      <div className="w-full max-w-[420px] mt-3 rounded-xl bg-slate-950/85 border border-slate-800 px-4 py-2.5 flex items-center justify-between gap-2">
        {level < 3 ? (
          <>
            <span className="text-xs text-sky-300 font-medium">
              Wave {level} — Clear targets to advance!
            </span>
            <span className="font-mono-hud text-xs text-amber-300 shrink-0">
              {waveKills}/{levelTarget}
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              {words.map((w, i) => (
                <span
                  key={i}
                  className={`font-pixel text-xs transition-all ${
                    i < unlockedCount ? 'text-amber-300' : 'text-slate-700'
                  }`}
                >
                  {i < unlockedCount ? w : '___'}
                </span>
              ))}
            </div>
            <span className="font-mono-hud text-xs text-slate-400 shrink-0">
              {unlockedCount}/{words.length}
            </span>
          </>
        )}
      </div>

      <div className="relative my-3 w-full max-w-[420px]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handleCanvasPointer}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') handleCanvasPointer(e);
          }}
          onPointerUp={() => {
            pointerXRef.current = null;
            keysRef.current.fire = false;
          }}
          onPointerLeave={() => {
            pointerXRef.current = null;
            keysRef.current.fire = false;
          }}
          className="w-full aspect-[420/500] rounded-2xl border-2 border-slate-700 bg-[#060916] shadow-[0_0_40px_rgba(56,189,248,0.18)] touch-none cursor-crosshair"
        />

        {bannerText && !isDone && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2.5 rounded-xl bg-slate-950/85 border border-sky-400/70 font-pixel text-[10px] sm:text-xs text-sky-200 whitespace-nowrap">
            {bannerText}
          </div>
        )}

        {isDone && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border-2 border-amber-400/80">
            <Sparkles className="w-9 h-9 text-amber-300 mb-3" />
            <div className="font-pixel text-xs text-sky-300 mb-2">STAGE 1 COMPLETE!</div>
            <p className="font-pixel text-lg sm:text-xl text-amber-300 leading-relaxed mb-6">
              "{config.game1.fullLine}"
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playInsertCoin();
                  onComplete();
                }}
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
              >
                Next: Rowlet Boss →
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-[420px] flex flex-col gap-2">
        <div className="flex sm:hidden items-center justify-between gap-2">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            className="flex-1 py-3.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center"
            aria-label="Move Left"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.fire = true)}
            onPointerUp={() => (keysRef.current.fire = false)}
            onPointerLeave={() => (keysRef.current.fire = false)}
            className="flex-[1.4] py-3.5 rounded-xl bg-orange-500 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2"
          >
            <Crosshair className="w-4 h-4" />
            <span>FIRE</span>
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            className="flex-1 py-3.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center"
            aria-label="Move Right"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
        <p className="text-center text-xs text-slate-400">
          Arrow Keys / A & D / Drag to fly · Spacebar to fire plasma bolts
        </p>
      </div>
    </div>
  );
};
