import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';
import { loadCutoutSprite } from '../../utils/sprites';

interface Game2Props {
  config: LetterConfig;
  onAddScore?: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  color: string;
  radius: number;
}

interface LootDrop {
  x: number;
  y: number;
  vy: number;
  kind: 'flower' | 'ring' | 'potion';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const ARENA_W = 460;
const ARENA_H = 480;
const BOSS_MAX_HP = 24;
const PLAYER_MAX_HP = 8;

export const Game2RowletBoss: React.FC<Game2Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onAddScoreRef = useRef(onAddScore);
  onAddScoreRef.current = onAddScore;

  const [bossHp, setBossHp] = useState(BOSS_MAX_HP);
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [flowers, setFlowers] = useState(0);
  const [rings, setRings] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'retry'>('playing');
  const [resetTick, setResetTick] = useState(0);

  const keysRef = useRef({ up: false, down: false, left: false, right: false, fire: false });
  const dashTriggerRef = useRef(false);
  const joystickTargetRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ') {
        e.preventDefault();
        keysRef.current.fire = true;
      }
      if (e.key === 'Shift' || e.key === 'e' || e.key === 'E') {
        dashTriggerRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === ' ') keysRef.current.fire = false;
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
    let nanaCanvas: HTMLCanvasElement | null = null;
    loadCutoutSprite(config.sprites.nanaMain).then((res) => {
      if (res) nanaCanvas = res.canvas;
    });

    let px = ARENA_W / 2;
    let py = ARENA_H - 76;
    let pHp = PLAYER_MAX_HP;
    let invulnFrames = 0;
    let dashFrames = 0;
    let dashCooldown = 0;
    let dashVx = 0;
    let dashVy = 0;

    let bx = ARENA_W / 2;
    let by = 105;
    let bVx = 1.4;
    let bHp = BOSS_MAX_HP;
    let currentPhase: 1 | 2 | 3 = 1;
    let bossFlash = 0;

    let lastShot = 0;
    let lastBossAttack = 0;
    let lastPotionSpawn = performance.now();
    let flowerCount = 0;
    let ringCount = 0;
    let ended = false;

    const bullets: Bullet[] = [];
    const drops: LootDrop[] = [];
    const particles: Particle[] = [];

    const drawRowletBoss = (x: number, y: number, time: number, enraged: boolean) => {
      ctx.save();
      const bob = Math.sin(time * 0.008) * 4;
      ctx.translate(Math.round(x), Math.round(y + bob));

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 38 - bob, 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      const wingAngle = Math.sin(time * 0.015) * 0.25;
      ctx.fillStyle = '#c29b6c';
      ctx.save();
      ctx.rotate(-wingAngle);
      ctx.beginPath();
      ctx.ellipse(-34, 4, 14, 22, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.rotate(wingAngle);
      ctx.beginPath();
      ctx.ellipse(34, 4, 14, 22, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = bossFlash > 0 ? '#ffffff' : '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = enraged ? '#f43f5e' : '#78350f';
      ctx.stroke();

      ctx.fillStyle = '#d6b68a';
      ctx.beginPath();
      ctx.arc(0, 12, 30, 0.15, Math.PI - 0.15);
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(-11, -7, 13, 0, Math.PI * 2);
      ctx.arc(11, -7, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-12, -7, 4.8, 0, Math.PI * 2);
      ctx.arc(12, -7, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-13.5, -8.5, 1.8, 0, Math.PI * 2);
      ctx.arc(10.5, -8.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (enraged) {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-19, -15);
        ctx.lineTo(-6, -11);
        ctx.moveTo(19, -15);
        ctx.lineTo(6, -11);
        ctx.stroke();
      }

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(5, -4);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-9, 13, 9, 5, -0.25, 0, Math.PI * 2);
      ctx.ellipse(9, 13, 9, 5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(0, 13, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-13, 30, 7, 5);
      ctx.fillRect(6, 30, 7, 5);

      ctx.restore();
    };

    const drawPotion = (x: number, y: number) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      // Glowing aura
      ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 2, 16, 0, Math.PI * 2);
      ctx.fill();
      // Cork + Bottle neck
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-3, -12, 6, 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5, -8, 10, 4);
      // Red potion flask
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      // + cross highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, 0, 3, 8);
      ctx.fillRect(-4, 2.5, 8, 3);
      ctx.restore();
    };

    const spawnDrop = (x: number, y: number, kind: 'flower' | 'ring' | 'potion') => {
      drops.push({ x, y, vy: -1.6, kind });
    };

    const loop = (now: number) => {
      ctx.fillStyle = '#1b1829';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < ARENA_W; gx += 38) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, ARENA_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < ARENA_H; gy += 38) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(ARENA_W, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, ARENA_W - 6, ARENA_H - 6);

      let mx = 0;
      let my = 0;
      if (joystickTargetRef.current) {
        const dx = joystickTargetRef.current.x - px;
        const dy = joystickTargetRef.current.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          mx = dx / dist;
          my = dy / dist;
        }
      } else {
        if (keysRef.current.left) mx -= 1;
        if (keysRef.current.right) mx += 1;
        if (keysRef.current.up) my -= 1;
        if (keysRef.current.down) my += 1;
        const mag = Math.hypot(mx, my);
        if (mag > 0) {
          mx /= mag;
          my /= mag;
        }
      }

      if (dashTriggerRef.current) {
        dashTriggerRef.current = false;
        if (dashCooldown <= 0 && !ended) {
          dashFrames = 12;
          dashCooldown = 36;
          invulnFrames = Math.max(invulnFrames, 18);
          dashVx = (mx !== 0 || my !== 0 ? mx : 0) * 10;
          dashVy = (mx !== 0 || my !== 0 ? my : -1) * 10;
          sound.playFlip();
        }
      }

      if (dashCooldown > 0) dashCooldown -= 1;
      if (invulnFrames > 0) invulnFrames -= 1;
      if (bossFlash > 0) bossFlash -= 1;

      if (dashFrames > 0) {
        px += dashVx;
        py += dashVy;
        dashFrames -= 1;
        particles.push({ x: px, y: py, vx: 0, vy: 0, life: 12, color: '#38bdf8' });
      } else {
        px += mx * 4.2;
        py += my * 4.2;
      }

      px = Math.max(24, Math.min(ARENA_W - 24, px));
      py = Math.max(46, Math.min(ARENA_H - 24, py));

      const shouldFire = keysRef.current.fire || joystickTargetRef.current !== null;
      if (!ended && shouldFire && now - lastShot > 190) {
        lastShot = now;
        const angle = Math.atan2(by - py, bx - px);
        bullets.push({
          x: px,
          y: py - 10,
          vx: Math.cos(angle) * 8.2,
          vy: Math.sin(angle) * 8.2,
          fromPlayer: true,
          color: '#38bdf8',
          radius: 6,
        });
        sound.playLaser();
      }

      // Periodically spawn a helpful Health Potion if player is hurt!
      if (!ended && pHp < PLAYER_MAX_HP && now - lastPotionSpawn > 4800) {
        lastPotionSpawn = now;
        spawnDrop(70 + Math.random() * (ARENA_W - 140), 140 + Math.random() * 140, 'potion');
      }

      // Gentler, easier Rowlet bullet patterns with wide gaps
      if (!ended) {
        const bossSpeed = currentPhase === 1 ? 1.45 : currentPhase === 2 ? 1.9 : 2.25;
        bx += Math.sign(bVx) * bossSpeed;
        if (bx < 60 || bx > ARENA_W - 60) bVx *= -1;
        by = 95 + Math.sin(now * 0.0018) * 20;

        const attackInterval = currentPhase === 1 ? 1650 : currentPhase === 2 ? 1400 : 1200;
        if (now - lastBossAttack > attackInterval) {
          lastBossAttack = now;
          if (currentPhase === 1) {
            const base = Math.atan2(py - by, px - bx);
            for (let k = -1; k <= 1; k++) {
              const a = base + k * 0.34;
              bullets.push({
                x: bx,
                y: by + 18,
                vx: Math.cos(a) * 1.95,
                vy: Math.sin(a) * 1.95,
                fromPlayer: false,
                color: '#fb923c',
                radius: 5,
              });
            }
          } else if (currentPhase === 2) {
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI * 2 * k) / 6 + now * 0.001;
              bullets.push({
                x: bx,
                y: by,
                vx: Math.cos(a) * 2.1,
                vy: Math.sin(a) * 2.1,
                fromPlayer: false,
                color: '#4ade80',
                radius: 5,
              });
            }
          } else {
            for (let k = 0; k < 8; k++) {
              const a = (Math.PI * 2 * k) / 8 + now * 0.0015;
              bullets.push({
                x: bx,
                y: by,
                vx: Math.cos(a) * 2.25,
                vy: Math.sin(a) * 2.25,
                fromPlayer: false,
                color: k % 2 === 0 ? '#f43f5e' : '#fde047',
                radius: 5,
              });
            }
          }
        }
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < -15 || b.x > ARENA_W + 15 || b.y < -15 || b.y > ARENA_H + 15) {
          bullets.splice(i, 1);
          continue;
        }

        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();

        if (b.fromPlayer && !ended) {
          if (Math.hypot(b.x - bx, b.y - by) < 38) {
            bullets.splice(i, 1);
            bHp = Math.max(0, bHp - 1);
            bossFlash = 5;
            setBossHp(bHp);
            onAddScoreRef.current?.(100);
            sound.playClick();

            for (let p = 0; p < 5; p++) {
              particles.push({
                x: b.x,
                y: b.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 16,
                color: '#fde047',
              });
            }

            if (bHp % 4 === 0 && bHp > 0) {
              const dropKind =
                pHp < PLAYER_MAX_HP && Math.random() < 0.45
                  ? 'potion'
                  : bHp % 8 === 0
                    ? 'ring'
                    : 'flower';
              spawnDrop(bx + (Math.random() - 0.5) * 40, by + 22, dropKind);
            }

            if (bHp <= 16 && currentPhase < 2) {
              currentPhase = 2;
              setPhase(2);
              sound.playLineClear();
            } else if (bHp <= 8 && currentPhase < 3) {
              currentPhase = 3;
              setPhase(3);
              sound.playLineClear();
            }

            if (bHp <= 0) {
              ended = true;
              onAddScoreRef.current?.(1000);
              sound.playVictory();
              for (let d = 0; d < 6; d++) {
                spawnDrop(
                  bx + (Math.random() - 0.5) * 70,
                  by + (Math.random() - 0.5) * 30,
                  d % 2 === 0 ? 'flower' : 'ring'
                );
              }
              flowerCount += 3;
              ringCount += 3;
              setFlowers(flowerCount);
              setRings(ringCount);
              setTimeout(() => setStatus('won'), 1100);
            }
          }
        } else if (!b.fromPlayer && !ended && invulnFrames <= 0) {
          if (Math.hypot(b.x - px, b.y - py) < 12) {
            bullets.splice(i, 1);
            pHp = Math.max(0, pHp - 1);
            invulnFrames = 60;
            setPlayerHp(pHp);
            sound.playHurt();
            if (pHp <= 0) {
              ended = true;
              setStatus('retry');
            }
          }
        }
      }

      // Drops: Yellow Flowers, Rings, and Health Potions
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy;
        d.vy = Math.min(1.8, d.vy + 0.06);
        if (d.y > ARENA_H - 36) d.y = ARENA_H - 36;

        const dist = Math.hypot(px - d.x, py - d.y);
        if (dist < 130) {
          d.x += (px - d.x) * 0.1;
          d.y += (py - d.y) * 0.1;
        }

        if (d.kind === 'potion') {
          drawPotion(d.x, d.y);
        } else {
          ctx.fillText(d.kind === 'flower' ? '🌼' : '💍', d.x, d.y);
        }

        if (dist < 28) {
          onAddScoreRef.current?.(150);
          if (d.kind === 'potion') {
            pHp = Math.min(PLAYER_MAX_HP, pHp + 2);
            setPlayerHp(pHp);
            sound.playHeart();
          } else if (d.kind === 'flower') {
            flowerCount += 1;
            setFlowers(flowerCount);
            sound.playCatch();
          } else {
            ringCount += 1;
            setRings(ringCount);
            sound.playCatch();
          }
          drops.splice(i, 1);
        }
      }

      if (bHp > 0) {
        drawRowletBoss(bx, by, now, currentPhase >= 2);
      }

      ctx.save();
      if (invulnFrames > 0 && Math.floor(invulnFrames / 4) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      if (nanaCanvas) {
        ctx.drawImage(nanaCanvas, Math.round(px - 22), Math.round(py - 22), 44, 44);
      } else {
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [config.sprites.nanaMain, resetTick]);

  const handleRestart = () => {
    sound.playClick();
    setBossHp(BOSS_MAX_HP);
    setPlayerHp(PLAYER_MAX_HP);
    setPhase(1);
    setFlowers(0);
    setRings(0);
    setStatus('playing');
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

        <div className="font-pixel text-[10px] sm:text-xs text-amber-300">
          STAGE 2 · {config.game2.bossName} (PHASE {phase}/3)
        </div>

        <div className="font-mono-hud text-xs text-slate-300 font-bold">
          🌼 {flowers} · 💍 {rings}
        </div>
      </header>

      {/* Dual Health Bars: Player HP Bar + Boss Rowlet HP Bar */}
      <div className="w-full max-w-[460px] mt-2 rounded-xl bg-slate-950/90 border border-slate-800 px-4 py-2.5 grid grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between text-[10px] font-pixel text-emerald-300 mb-1">
            <span>YOUR HP</span>
            <span>{playerHp}/{PLAYER_MAX_HP}</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-150"
              style={{ width: `${(playerHp / PLAYER_MAX_HP) * 100}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[10px] font-pixel text-rose-300 mb-1">
            <span>{config.game2.bossName}</span>
            <span>{bossHp}/{BOSS_MAX_HP}</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-orange-400 transition-all duration-150"
              style={{ width: `${(bossHp / BOSS_MAX_HP) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Arena Canvas */}
      <div className="relative my-3 w-full max-w-[460px]">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            joystickTargetRef.current = {
              x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
              y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
            };
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') {
              const rect = e.currentTarget.getBoundingClientRect();
              joystickTargetRef.current = {
                x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
                y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
              };
            }
          }}
          onPointerUp={() => {
            joystickTargetRef.current = null;
          }}
          onPointerLeave={() => {
            joystickTargetRef.current = null;
          }}
          className="w-full aspect-[460/480] rounded-2xl border-2 border-amber-400/50 shadow-[0_0_40px_rgba(251,191,36,0.18)] touch-none cursor-crosshair"
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border-2 border-amber-400/80">
            {status === 'won' ? (
              <>
                <Sparkles className="w-9 h-9 text-amber-300 mb-3" />
                <div className="font-pixel text-xs text-emerald-300 mb-2">ROWLET DEFEATED!</div>
                <div className="text-2xl mb-3">🌼 ×{flowers} &nbsp; 💍 ×{rings}</div>
                <p className="text-sm sm:text-base text-amber-100 leading-relaxed max-w-sm mb-6">
                  {config.game2.loreHint}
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
                    Follow Rowlet →
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rematch</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="font-pixel text-sm text-rose-400 mb-2">KNOCKED OUT!</div>
                <p className="text-sm text-slate-300 mb-5">
                  Grab red Health Potions 🧪 to heal and dash through feathers!
                </p>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
                >
                  Try Again
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="w-full max-w-[460px] flex flex-col gap-2">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.fire = true)}
            onPointerUp={() => (keysRef.current.fire = false)}
            onPointerLeave={() => (keysRef.current.fire = false)}
            className="sm:hidden flex-1 py-3 rounded-xl bg-sky-500 text-slate-950 font-pixel text-xs cursor-pointer"
          >
            AUTO-AIM SHOOT
          </button>
          <button
            type="button"
            onClick={() => {
              dashTriggerRef.current = true;
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>DASH (Shift)</span>
          </button>
        </div>
        <p className="text-center text-xs text-slate-400">
          WASD / Arrows or drag to move · Space to fire · Collect 🧪 Potions (+2 HP)
        </p>
      </div>
    </div>
  );
};
