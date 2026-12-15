import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';
import { loadCutoutSprite } from '../../utils/sprites';

interface Game4Props {
  config: LetterConfig;
  onAddScore: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'brick' | 'question' | 'pipe' | 'warpPipe';
  hit?: boolean;
}

interface MouseEnemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
  alive: boolean;
  squishTimer: number;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const VIEW_W = 540;
const VIEW_H = 340;

interface LevelDef {
  id: 1 | 2 | 3;
  name: string;
  theme: 'overworld' | 'underground' | 'sunset';
  worldW: number;
  platforms: Platform[];
  mice: MouseEnemy[];
  warpX: number;
  hasFlagpole?: boolean;
}

function buildLevels(): LevelDef[] {
  return [
    {
      id: 1,
      name: 'WORLD 1-1 · SUNNY HILLS',
      theme: 'overworld',
      worldW: 960,
      warpX: 855,
      platforms: [
        { x: 0, y: 290, w: 460, h: 50, kind: 'ground' },
        { x: 510, y: 290, w: 450, h: 50, kind: 'ground' },
        { x: 180, y: 205, w: 32, h: 28, kind: 'question' },
        { x: 212, y: 205, w: 96, h: 28, kind: 'brick' },
        { x: 308, y: 205, w: 32, h: 28, kind: 'question' },
        { x: 560, y: 210, w: 120, h: 26, kind: 'brick' },
        { x: 390, y: 248, w: 46, h: 42, kind: 'pipe' },
        { x: 840, y: 236, w: 54, h: 54, kind: 'warpPipe' },
      ],
      mice: [
        { id: 1, x: 260, y: 205, vx: 0.72, minX: 215, maxX: 300, alive: true, squishTimer: 0 },
        { id: 2, x: 640, y: 290, vx: -0.82, minX: 540, maxX: 780, alive: true, squishTimer: 0 },
      ],
    },
    {
      id: 2,
      name: 'WORLD 1-2 · UNDERGROUND TUNNEL',
      theme: 'underground',
      worldW: 980,
      warpX: 865,
      platforms: [
        { x: 0, y: 290, w: 980, h: 50, kind: 'ground' },
        { x: 0, y: 0, w: 980, h: 36, kind: 'brick' },
        { x: 170, y: 210, w: 140, h: 26, kind: 'brick' },
        { x: 390, y: 175, w: 32, h: 28, kind: 'question' },
        { x: 422, y: 175, w: 110, h: 26, kind: 'brick' },
        { x: 630, y: 215, w: 130, h: 26, kind: 'brick' },
        { x: 330, y: 250, w: 44, h: 40, kind: 'pipe' },
        { x: 850, y: 236, w: 54, h: 54, kind: 'warpPipe' },
      ],
      mice: [
        { id: 3, x: 235, y: 210, vx: 0.78, minX: 180, maxX: 300, alive: true, squishTimer: 0 },
        { id: 4, x: 690, y: 215, vx: -0.85, minX: 640, maxX: 745, alive: true, squishTimer: 0 },
      ],
    },
    {
      id: 3,
      name: 'WORLD 1-3 · CASTLE BRIDGE',
      theme: 'sunset',
      worldW: 920,
      warpX: 820,
      hasFlagpole: true,
      platforms: [
        { x: 0, y: 290, w: 360, h: 50, kind: 'ground' },
        { x: 410, y: 260, w: 130, h: 24, kind: 'brick' },
        { x: 580, y: 290, w: 340, h: 50, kind: 'ground' },
        { x: 190, y: 205, w: 32, h: 28, kind: 'question' },
        { x: 660, y: 210, w: 96, h: 24, kind: 'brick' },
      ],
      mice: [
        { id: 5, x: 690, y: 290, vx: -0.9, minX: 600, maxX: 775, alive: true, squishTimer: 0 },
      ],
    },
  ];
}

export const Game4MarioMice: React.FC<Game4Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalMice = config.game4.miceCount;
  const onAddScoreRef = useRef(onAddScore);
  onAddScoreRef.current = onAddScore;

  const [levelIdx, setLevelIdx] = useState(0);
  const [stompedTotal, setStompedTotal] = useState(0);
  const [coins, setCoins] = useState(0);
  const [warpHint, setWarpHint] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [resetTick, setResetTick] = useState(0);

  const keysRef = useRef({ left: false, right: false, jump: false, down: false });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        keysRef.current.jump = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        keysRef.current.jump = false;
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

    let customSpriteCanvas: HTMLCanvasElement | null = null;
    if (config.sprites.marioPlayerUrl) {
      loadCutoutSprite(config.sprites.marioPlayerUrl).then((res) => {
        if (res) customSpriteCanvas = res.canvas;
      });
    }

    const levels = buildLevels();
    let curLvl = 0;
    let totalStomped = 0;
    let coinCount = 0;
    const particles: PopParticle[] = [];

    let px = 48;
    let py = 240;
    const pw = 28;
    const ph = 42;
    let vx = 0;
    let vy = 0;
    let facing: 1 | -1 = 1;
    let grounded = false;
    let finished = false;
    let warpAnim = 0;
    let hurtCooldown = 0;
    let animId = 0;
    let tick = 0;
    let lastTime = performance.now();

    const drawPrincessPeach = (x: number, y: number, dir: 1 | -1, walkTick: number) => {
      ctx.save();
      ctx.translate(Math.round(x + pw / 2), Math.round(y + ph / 2));
      ctx.scale(dir, 1);

      if (customSpriteCanvas) {
        ctx.drawImage(customSpriteCanvas, -20, -24, 40, 46);
        ctx.restore();
        return;
      }

      const step = grounded && Math.abs(vx) > 0.4 ? Math.sin(walkTick * 0.22) * 2 : 0;

      ctx.fillStyle = '#facc15';
      ctx.fillRect(-5, -22, 10, 4);
      ctx.fillRect(-5, -25, 2, 3);
      ctx.fillRect(-1, -26, 2, 4);
      ctx.fillRect(3, -25, 2, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-1, -22, 2, 2);

      ctx.fillStyle = '#fde047';
      ctx.fillRect(-11, -18, 20, 14);
      ctx.fillRect(-13, -10, 8, 14);

      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-5, -17, 12, 11);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(2, -14, 3, 4);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-1, -10, 3, 2);

      ctx.fillStyle = '#f472b6';
      ctx.fillRect(-7, -5, 14, 10);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-9, 5, 18, 12);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(-10, 14, 20, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-1, -3, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 0, 4, 4);

      ctx.fillStyle = '#db2777';
      ctx.fillRect(-5, 18 + step, 4, 3);
      ctx.fillRect(1, 18 - step, 4, 3);

      ctx.restore();
    };

    const drawMouse = (m: MouseEnemy) => {
      ctx.save();
      ctx.translate(Math.round(m.x), Math.round(m.y));
      if (!m.alive) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-12, -5, 24, 5);
        ctx.restore();
        return;
      }
      const dir = m.vx >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(-18, -8, 8, 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-11, -13, 22, 13);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -10, 14, 7);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(3, -18, 6, 6);
      ctx.fillRect(-2, -17, 5, 5);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, -10, 3, 3);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(10, -7, 3, 3);
      ctx.restore();
    };

    const advanceLevel = () => {
      if (curLvl < levels.length - 1) {
        curLvl += 1;
        setLevelIdx(curLvl);
        px = 48;
        py = 230;
        vx = 0;
        vy = 0;
        warpAnim = 0;
        setWarpHint(null);
        sound.playLineClear();
      }
    };

    const loop = (now: number) => {
      // Normalized 60fps delta-time so 120Hz/144Hz monitors/phones run at steady classic pace!
      const dt = Math.min(1.8, Math.max(0.4, (now - lastTime) / 16.6667));
      lastTime = now;
      tick += dt;
      if (hurtCooldown > 0) hurtCooldown = Math.max(0, hurtCooldown - dt);

      const lvl = levels[curLvl];
      const platforms = lvl.platforms;
      const mice = lvl.mice;
      const levelMiceDone = mice.every((m) => !m.alive);

      if (warpAnim > 0) {
        warpAnim -= dt;
        py += 1.2 * dt;
        if (warpAnim <= 0) {
          advanceLevel();
        }
      } else if (!finished) {
        // Slower, super comfortable classic Mario pacing
        if (keysRef.current.left) {
          vx = Math.max(-2.55, vx - 0.45 * dt);
          facing = -1;
        } else if (keysRef.current.right) {
          vx = Math.min(2.55, vx + 0.45 * dt);
          facing = 1;
        } else {
          vx *= Math.pow(0.76, dt);
          if (Math.abs(vx) < 0.08) vx = 0;
        }

        if (keysRef.current.jump && grounded) {
          vy = -9.6;
          grounded = false;
          sound.playFlip();
        }

        vy = Math.min(9.5, vy + 0.4 * dt);

        px += vx * dt;
        px = Math.max(8, Math.min(lvl.worldW - pw - 8, px));
        for (const plat of platforms) {
          if (px + pw > plat.x && px < plat.x + plat.w && py + ph > plat.y + 4 && py < plat.y + plat.h) {
            if (vx > 0) px = plat.x - pw;
            else if (vx < 0) px = plat.x + plat.w;
          }
        }

        const prevBottom = py + ph;
        const prevTop = py;
        py += vy * dt;
        grounded = false;
        for (const plat of platforms) {
          if (px + pw > plat.x + 2 && px < plat.x + plat.w - 2) {
            if (vy >= 0 && py + ph >= plat.y && prevBottom <= plat.y + 12) {
              py = plat.y - ph;
              vy = 0;
              grounded = true;
            } else if (vy < 0 && py <= plat.y + plat.h && prevTop >= plat.y + plat.h - 12) {
              py = plat.y + plat.h;
              vy = 1;
              if (plat.kind === 'question' && !plat.hit) {
                plat.hit = true;
                coinCount += 1;
                setCoins(coinCount);
                onAddScoreRef.current(100);
                sound.playCatch();
                for (let k = 0; k < 6; k++) {
                  particles.push({
                    x: plat.x + 16,
                    y: plat.y - 8,
                    vx: (Math.random() - 0.5) * 2.6,
                    vy: -2.2 - Math.random() * 1.8,
                    life: 20,
                    color: '#fde047',
                  });
                }
              }
            }
          }
        }

        if (py > VIEW_H + 40) {
          px = 48;
          py = 220;
          vx = 0;
          vy = 0;
          sound.playHurt();
        }

        if (!lvl.hasFlagpole) {
          const onWarpPipe = Math.abs(px + pw / 2 - (lvl.warpX + 27)) < 28 && py + ph <= 246 && grounded;
          if (onWarpPipe) {
            if (levelMiceDone) {
              setWarpHint('Press ↓ (or Down) to enter Warp Tunnel!');
              if (keysRef.current.down) {
                sound.playRotate();
                warpAnim = 22;
              }
            } else {
              setWarpHint('Stomp the mice in this stage before warping!');
            }
          } else {
            setWarpHint(null);
          }
        } else {
          if (Math.abs(px + pw / 2 - lvl.warpX) < 28 && totalStomped >= totalMice) {
            finished = true;
            sound.playVictory();
            onAddScoreRef.current(500);
            setTimeout(() => setIsDone(true), 700);
          } else if (Math.abs(px + pw / 2 - lvl.warpX) < 34 && totalStomped < totalMice) {
            setWarpHint('Stomp the final mouse first!');
          } else {
            setWarpHint(null);
          }
        }
      }

      const camX = Math.max(0, Math.min(lvl.worldW - VIEW_W, px - VIEW_W * 0.36));

      if (lvl.theme === 'overworld') {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#3b82f6');
        g.addColorStop(1, '#93c5fd');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        ctx.fillStyle = '#16a34a';
        [90, 420, 740].forEach((hx) => {
          const sx = hx - camX * 0.4;
          ctx.beginPath();
          ctx.arc(sx, 290, 70, Math.PI, 0);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        [130, 450, 770].forEach((cx, i) => {
          const sx = cx - camX * 0.25;
          ctx.fillRect(Math.round(sx), 48 + (i % 2) * 24, 56, 16);
          ctx.fillRect(Math.round(sx + 10), 40 + (i % 2) * 24, 36, 8);
        });
      } else if (lvl.theme === 'underground') {
        ctx.fillStyle = '#090d1a';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#4c1d95');
        g.addColorStop(0.55, '#db2777');
        g.addColorStop(1, '#fb923c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      ctx.save();
      ctx.translate(-Math.round(camX), 0);

      for (const plat of platforms) {
        if (plat.kind === 'ground') {
          ctx.fillStyle = lvl.theme === 'underground' ? '#1e3a8a' : '#92400e';
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
          ctx.fillStyle = lvl.theme === 'underground' ? '#38bdf8' : '#22c55e';
          ctx.fillRect(plat.x, plat.y, plat.w, 8);
        } else if (plat.kind === 'brick') {
          ctx.fillStyle = lvl.theme === 'underground' ? '#1d4ed8' : '#b45309';
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        } else if (plat.kind === 'question') {
          ctx.fillStyle = plat.hit ? '#78350f' : '#facc15';
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
          if (!plat.hit) {
            ctx.fillStyle = '#78350f';
            ctx.font = 'bold 14px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('?', plat.x + 16, plat.y + 20);
          }
        } else {
          const isWarp = plat.kind === 'warpPipe';
          ctx.fillStyle = isWarp ? '#15803d' : '#16a34a';
          ctx.fillRect(plat.x + 4, plat.y + 12, plat.w - 8, plat.h - 12);
          ctx.fillStyle = isWarp ? '#4ade80' : '#22c55e';
          ctx.fillRect(plat.x, plat.y, plat.w, 14);
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x, plat.y, plat.w, 14);
          if (isWarp && levelMiceDone) {
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 10px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('WARP ↓', plat.x + plat.w / 2, plat.y - 10);
          }
        }
      }

      if (lvl.hasFlagpole) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(lvl.warpX, 110, 6, 180);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(lvl.warpX + 3, 108, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(lvl.warpX + 6, 116, 34, 22);
      }

      for (const m of mice) {
        if (m.alive) {
          m.x += m.vx * dt;
          if (m.x < m.minX || m.x > m.maxX) m.vx *= -1;

          const overlapX = px + pw > m.x - 13 && px < m.x + 13;
          const overlapY = py + ph > m.y - 16 && py < m.y;
          if (overlapX && overlapY && !finished && warpAnim <= 0) {
            const isStomp = vy > 0 && py + ph - vy * dt <= m.y + 2;
            if (isStomp) {
              m.alive = false;
              m.squishTimer = 26;
              vy = -7.8;
              totalStomped += 1;
              setStompedTotal(totalStomped);
              onAddScoreRef.current(250);
              sound.playCatch();
              for (let p = 0; p < 10; p++) {
                particles.push({
                  x: m.x,
                  y: m.y - 8,
                  vx: (Math.random() - 0.5) * 4,
                  vy: -1 - Math.random() * 2.5,
                  life: 22,
                  color: p % 2 === 0 ? '#fde047' : '#ffffff',
                });
              }
            } else if (hurtCooldown <= 0) {
              hurtCooldown = 36;
              vy = -5.0;
              vx = px < m.x ? -3.0 : 3.0;
              sound.playHurt();
            }
          }
        } else if (m.squishTimer > 0) {
          m.squishTimer -= dt;
        }
        if (m.alive || m.squishTimer > 0) drawMouse(m);
      }

      if (hurtCooldown <= 0 || Math.floor(hurtCooldown / 4) % 2 === 0) {
        drawPrincessPeach(px, py, facing, tick);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 4, 4);
      }

      ctx.restore();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [config.sprites.marioPlayerUrl, totalMice, resetTick]);

  const handleRestart = () => {
    sound.playClick();
    setLevelIdx(0);
    setStompedTotal(0);
    setCoins(0);
    setWarpHint(null);
    setIsDone(false);
    setResetTick((t) => t + 1);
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

        <div className="font-pixel text-[10px] sm:text-xs text-rose-300">
          STAGE 4 · WORLD 1-{levelIdx + 1}
        </div>

        <div className="font-mono-hud text-xs text-amber-300 font-bold">
          🪙 {coins} · 🐁 {stompedTotal}/{totalMice}
        </div>
      </header>

      <div className="w-full max-w-[560px] mt-2 rounded-xl bg-slate-950/85 border border-slate-800 px-4 py-2 flex items-center justify-between text-xs text-slate-300">
        <span>{warpHint || 'Princess Peach: Stomp mice & take Warp Tunnels to World 1-3!'}</span>
        <span className="font-pixel text-[10px] text-amber-300 shrink-0">
          {'🐁'.repeat(stompedTotal)}
        </span>
      </div>

      <div className="relative my-3 w-full max-w-[560px]">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          className="w-full aspect-[540/340] rounded-2xl border-2 border-amber-400/60 shadow-[0_0_40px_rgba(244,63,94,0.2)] touch-none"
        />

        {isDone && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border-2 border-amber-400">
            <Sparkles className="w-9 h-9 text-amber-300 mb-3" />
            <div className="font-pixel text-xs text-emerald-300 mb-2">
              WORLD 1-3 CLEARED! 5/5 MICE!
            </div>
            <p className="font-pixel text-sm sm:text-base text-amber-200 leading-relaxed mb-6">
              Princess Peach cracked the 5-mice code!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playInsertCoin();
                  onComplete();
                }}
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
              >
                Next: Prom Tetris →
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

      <div className="w-full max-w-[560px] flex flex-col gap-2">
        <div className="flex sm:hidden items-center gap-2">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            className="flex-1 py-3 rounded-xl bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Left"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.down = true)}
            onPointerUp={() => (keysRef.current.down = false)}
            onPointerLeave={() => (keysRef.current.down = false)}
            className="flex-1 py-3 rounded-xl bg-emerald-700 text-white flex justify-center"
            aria-label="Enter Warp Tunnel"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            className="flex-1 py-3 rounded-xl bg-slate-800 border border-slate-700 flex justify-center"
            aria-label="Right"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.jump = true)}
            onPointerUp={() => (keysRef.current.jump = false)}
            onPointerLeave={() => (keysRef.current.jump = false)}
            className="flex-[1.3] py-3 rounded-xl bg-rose-500 text-white font-pixel text-xs flex items-center justify-center gap-1"
          >
            <ArrowUp className="w-4 h-4" />
            <span>JUMP</span>
          </button>
        </div>
        <p className="text-center text-xs text-slate-400">
          Arrow Keys / WASD to run & jump · Stand on Warp Pipe & press Down (↓) to enter tunnel!
        </p>
      </div>
    </div>
  );
};
