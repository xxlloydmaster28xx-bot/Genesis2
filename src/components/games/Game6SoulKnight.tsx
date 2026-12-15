import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';

interface Game6Props {
  config: LetterConfig;
  onAddScore?: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

// Crisp true low-res pixel-art buffer scaled up via CSS `pixelated`!
const ARENA_W = 260;
const ARENA_H = 220;
const WALL = 16;
const TILE = 16;
const MAX_HP = 10;
const MAX_SHIELD = 5;
const MAX_ENERGY = 120;

type EnemyKind = 'slime' | 'goblin' | 'skeleton' | 'mage' | 'boss';

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'pillar' | 'crate';
  hp: number;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  flash: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  radius: number;
  color: string;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'potion' | 'energy' | 'upgrade';
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  life: number;
}

interface DamageText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

function rectCircleCollide(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < cr * cr;
}

export const Game6SoulKnight: React.FC<Game6Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalRooms = Math.max(5, config.game6?.totalRooms || 6);
  const onAddScoreRef = useRef(onAddScore);
  onAddScoreRef.current = onAddScore;

  const [room, setRoom] = useState<number>(1);
  const [hp, setHp] = useState<number>(MAX_HP);
  const [shield, setShield] = useState<number>(MAX_SHIELD);
  const [energy, setEnergy] = useState<number>(MAX_ENERGY);
  const [weaponMode, setWeaponMode] = useState<'blaster' | 'sword'>('blaster');
  const [weaponTier, setWeaponTier] = useState<number>(1);
  const [enemiesLeft, setEnemiesLeft] = useState<number>(4);
  const [roomBanner, setRoomBanner] = useState<string | null>('1-1 · DUNGEON GATE');
  const [status, setStatus] = useState<'playing' | 'won' | 'retry'>('playing');
  const [resetTick, setResetTick] = useState<number>(0);

  const keysRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    attack: false,
  });
  const dashReqRef = useRef(false);
  const weaponReqRef = useRef<'blaster' | 'sword'>('blaster');
  const pointerMoveRef = useRef<{ x: number; y: number } | null>(null);

  const switchWeapon = (next?: 'blaster' | 'sword') => {
    const target = next || (weaponReqRef.current === 'blaster' ? 'sword' : 'blaster');
    weaponReqRef.current = target;
    setWeaponMode(target);
    sound.playClick();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ') {
        e.preventDefault();
        keysRef.current.attack = true;
      }
      if (e.key === 'q' || e.key === 'Q' || e.key === 'Tab') {
        e.preventDefault();
        switchWeapon();
      }
      if (e.key === 'Shift' || e.key === 'e' || e.key === 'E') {
        dashReqRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === ' ') keysRef.current.attack = false;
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
    ctx.imageSmoothingEnabled = false;

    let animId = 0;
    let lastTime = performance.now();
    let currentRoom = 1;
    let px = ARENA_W / 2;
    let py = ARENA_H - 36;
    let aimAngle = -Math.PI / 2;
    let pHp = MAX_HP;
    let pShield = MAX_SHIELD;
    let pEnergy = MAX_ENERGY;
    let tier = 1;

    let invulnFrames = 0;
    let hurtFlash = 0;
    let lastDamagedTime = performance.now();
    let dashFrames = 0;
    let dashCooldown = 0;
    let dashVx = 0;
    let dashVy = 0;
    let lastAttack = 0;
    let ended = false;

    let obstacles: Obstacle[] = [];
    let enemies: Enemy[] = [];
    const projectiles: Projectile[] = [];
    const pickups: Pickup[] = [];
    const slashes: SlashArc[] = [];
    const particles: Particle[] = [];
    const dmgTexts: DamageText[] = [];

    let chest: { x: number; y: number; opened: boolean } | null = null;
    let portalOpen = false;
    const portalPos = { x: ARENA_W / 2, y: WALL + 20 };

    const showBanner = (text: string) => {
      setRoomBanner(text);
      window.setTimeout(() => setRoomBanner(null), 1600);
    };

    const generateRoom = (roomIdx: number) => {
      projectiles.length = 0;
      pickups.length = 0;
      slashes.length = 0;
      dmgTexts.length = 0;
      obstacles = [];
      enemies = [];
      chest = null;
      portalOpen = false;

      px = ARENA_W / 2;
      py = ARENA_H - 34;

      // Pixel-grid aligned stone pillars & wooden crates
      const preset = (roomIdx + Math.floor(Math.random() * 3)) % 3;
      if (preset === 0) {
        obstacles.push(
          { x: 56, y: 68, w: 18, h: 18, kind: 'pillar', hp: 999 },
          { x: ARENA_W - 74, y: 68, w: 18, h: 18, kind: 'pillar', hp: 999 },
          { x: 56, y: 136, w: 18, h: 18, kind: 'pillar', hp: 999 },
          { x: ARENA_W - 74, y: 136, w: 18, h: 18, kind: 'pillar', hp: 999 }
        );
      } else if (preset === 1) {
        obstacles.push(
          { x: 92, y: 100, w: 18, h: 18, kind: 'pillar', hp: 999 },
          { x: ARENA_W - 110, y: 100, w: 18, h: 18, kind: 'pillar', hp: 999 }
        );
      } else {
        obstacles.push(
          { x: 74, y: 102, w: 20, h: 20, kind: 'pillar', hp: 999 },
          { x: ARENA_W - 94, y: 102, w: 20, h: 20, kind: 'pillar', hp: 999 }
        );
      }

      const crates = [
        { x: 24, y: 54 },
        { x: ARENA_W - 40, y: 54 },
        { x: 24, y: ARENA_H - 58 },
        { x: ARENA_W - 40, y: ARENA_H - 58 },
      ];
      crates.forEach((c, i) => {
        if (Math.random() < 0.8 || i % 2 === 0) {
          obstacles.push({ x: c.x, y: c.y, w: 14, h: 14, kind: 'crate', hp: 2 });
        }
      });

      if (roomIdx === totalRooms) {
        enemies.push({
          id: 999,
          kind: 'boss',
          x: ARENA_W / 2,
          y: 62,
          vx: 0.72,
          vy: 0.38,
          radius: 14,
          hp: 30,
          maxHp: 30,
          fireCd: 70,
          flash: 0,
        });
        enemies.push(
          {
            id: 1001,
            kind: 'goblin',
            x: 54,
            y: 54,
            vx: 0.75,
            vy: 0.5,
            radius: 7,
            hp: 4,
            maxHp: 4,
            fireCd: 80,
            flash: 0,
          },
          {
            id: 1002,
            kind: 'skeleton',
            x: ARENA_W - 54,
            y: 54,
            vx: -0.7,
            vy: 0.45,
            radius: 7,
            hp: 4,
            maxHp: 4,
            fireCd: 90,
            flash: 0,
          }
        );
        showBanner(`1-${roomIdx} BOSS · DARK GRAND KNIGHT!`);
      } else {
        const count = 3 + roomIdx;
        const kinds: EnemyKind[] =
          roomIdx === 1
            ? ['slime', 'goblin']
            : roomIdx <= 3
              ? ['slime', 'goblin', 'skeleton']
              : ['goblin', 'skeleton', 'mage'];
        for (let i = 0; i < count; i++) {
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const ex = 34 + Math.random() * (ARENA_W - 68);
          const ey = 32 + Math.random() * 72;
          const baseHp = kind === 'slime' ? 3 : kind === 'goblin' ? 4 : kind === 'skeleton' ? 5 : 6;
          enemies.push({
            id: roomIdx * 100 + i,
            kind,
            x: ex,
            y: ey,
            vx: (Math.random() - 0.5) * 1.25,
            vy: (Math.random() - 0.5) * 1.15,
            radius: kind === 'mage' ? 8 : 7,
            hp: baseHp + Math.floor(roomIdx / 3),
            maxHp: baseHp + Math.floor(roomIdx / 3),
            fireCd: 55 + Math.floor(Math.random() * 65),
            flash: 0,
          });
        }
        showBanner(`1-${roomIdx} · DEFEAT ALL MONSTERS!`);
      }

      setRoom(roomIdx);
      setEnemiesLeft(enemies.length);
    };

    generateRoom(1);

    const drawTorch = (tx: number, ty: number, now: number) => {
      const flicker = Math.sin(now * 0.02 + tx) > 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
      ctx.fillRect(tx - 6, ty - 6, 14, 14);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx, ty + 2, 2, 5);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(tx - 1, ty - 2 - flicker, 4, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(tx, ty - 1 - flicker, 2, 2);
    };

    const drawKnightPlayer = (x: number, y: number, now: number) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      ctx.save();
      ctx.translate(ix, iy);

      if (invulnFrames > 0 && Math.floor(invulnFrames / 4) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Pixel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-6, 6, 12, 3);

      // Red cloak
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-5, -1, 10, 7);

      // Knight armored body + steel helmet
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-4, -3, 8, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-5, -8, 10, 6);

      // Helmet plume
      const bob = Math.sin(now * 0.015) > 0 ? 1 : 0;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-2, -11 + bob, 4, 3);

      // Visor + Glowing Eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, -5, 8, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-3, -5, 2, 1);
      ctx.fillRect(1, -5, 2, 1);

      // Pixel Weapon
      ctx.save();
      ctx.rotate(aimAngle);
      if (weaponReqRef.current === 'sword') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(4, -1, 3, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(7, -2, 8, 3);
      } else {
        ctx.fillStyle = tier >= 3 ? '#c084fc' : tier === 2 ? '#38bdf8' : '#64748b';
        ctx.fillRect(4, -2, 7, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(10, -1, 2, 2);
      }
      ctx.restore();

      ctx.restore();
    };

    const drawEnemy = (e: Enemy, now: number) => {
      const ix = Math.round(e.x);
      const iy = Math.round(e.y);
      ctx.save();
      ctx.translate(ix, iy);

      const flash = e.flash > 0;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-e.radius + 1, e.radius - 2, e.radius * 2 - 2, 3);

      if (e.kind === 'slime') {
        const squish = Math.sin(now * 0.012 + e.id) > 0 ? 1 : 0;
        ctx.fillStyle = flash ? '#ffffff' : '#22c55e';
        ctx.fillRect(-6 - squish, -4 + squish, 12 + squish * 2, 10 - squish);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(-4, -3 + squish, 3, 2);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-3, -1 + squish, 2, 2);
        ctx.fillRect(1, -1 + squish, 2, 2);
      } else if (e.kind === 'goblin') {
        ctx.fillStyle = flash ? '#ffffff' : '#65a30d';
        ctx.fillRect(-5, -6, 10, 11);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-5, 0, 10, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-3, -4, 2, 2);
        ctx.fillRect(1, -4, 2, 2);
      } else if (e.kind === 'skeleton') {
        ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
        ctx.fillRect(-5, -7, 10, 12);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-3, -4, 2, 2);
        ctx.fillRect(1, -4, 2, 2);
        ctx.fillRect(-3, 0, 6, 2);
      } else if (e.kind === 'mage') {
        ctx.fillStyle = flash ? '#ffffff' : '#7e22ce';
        ctx.fillRect(-6, -5, 12, 12);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(-7, -7, 14, 3);
        ctx.fillRect(-4, -10, 8, 3);
        ctx.fillRect(-2, -12, 4, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-3, -3, 2, 2);
        ctx.fillRect(1, -3, 2, 2);
      } else {
        // Pixel Dark Grand Knight Boss
        ctx.fillStyle = flash ? '#ffffff' : '#312e81';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(-11, -13, 22, 9);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-12, -17, 3, 7);
        ctx.fillRect(9, -17, 3, 7);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-6, -8, 4, 3);
        ctx.fillRect(2, -8, 4, 3);

        // Pixel Boss HP Bar
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-14, -22, 28, 4);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-13, -21, Math.round(26 * (e.hp / e.maxHp)), 2);
      }

      ctx.restore();
    };

    const emitParticles = (x: number, y: number, color: string, count = 7) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 0.6 + Math.random() * 2.0;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 16,
          color,
          size: 2,
        });
      }
    };

    const damagePlayer = () => {
      if (invulnFrames > 0 || ended) return;
      invulnFrames = 45;
      hurtFlash = 10;
      lastDamagedTime = performance.now();
      sound.playHurt();

      if (pShield > 0) {
        pShield = Math.max(0, pShield - 1);
        setShield(pShield);
      } else {
        pHp = Math.max(0, pHp - 1);
        setHp(pHp);
        if (pHp <= 0) {
          ended = true;
          setStatus('retry');
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(1.8, Math.max(0.4, (now - lastTime) / 16.6667));
      lastTime = now;

      // Crisp Pixel Stone Dungeon Floor
      ctx.fillStyle = '#1b1829';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      for (let ty = WALL; ty < ARENA_H - WALL; ty += TILE) {
        for (let tx = WALL; tx < ARENA_W - WALL; tx += TILE) {
          const alt = ((tx + ty) / TILE) % 2 === 0;
          ctx.fillStyle = alt ? '#242038' : '#1f1c30';
          ctx.fillRect(tx, ty, TILE - 1, TILE - 1);
        }
      }

      // Dungeon 3D Pixel Brick Walls
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, ARENA_W, WALL);
      ctx.fillRect(0, ARENA_H - WALL, ARENA_W, WALL);
      ctx.fillRect(0, 0, WALL, ARENA_H);
      ctx.fillRect(ARENA_W - WALL, 0, WALL, ARENA_H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, WALL - 4, ARENA_W, 4);
      ctx.fillStyle = '#1e293b';
      for (let wx = 0; wx < ARENA_W; wx += 16) {
        ctx.fillRect(wx, 0, 1, WALL);
        ctx.fillRect(wx, ARENA_H - WALL, 1, WALL);
      }

      // Energy Doors (Top & Bottom Hallways — sealed with purple laser during fight!)
      const gateX = ARENA_W / 2 - 20;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(gateX, 0, 40, WALL);
      ctx.fillRect(gateX, ARENA_H - WALL, 40, WALL);
      if (!portalOpen) {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(gateX + 2, 6, 36, 2);
        ctx.fillRect(gateX + 2, 10, 36, 2);
        ctx.fillRect(gateX + 2, ARENA_H - 10, 36, 2);
      }

      // Flickering Wall Torches
      drawTorch(48, 8, now);
      drawTorch(ARENA_W - 50, 8, now);
      drawTorch(48, ARENA_H - 10, now);
      drawTorch(ARENA_W - 50, ARENA_H - 10, now);

      if (!ended && pShield < MAX_SHIELD && now - lastDamagedTime > 3200) {
        pShield += 1;
        setShield(pShield);
        lastDamagedTime = now - 2200;
      }

      if (!ended && pEnergy < MAX_ENERGY && Math.random() < 0.08 * dt) {
        pEnergy = Math.min(MAX_ENERGY, pEnergy + 1);
        setEnergy(pEnergy);
      }

      let mx = 0;
      let my = 0;
      if (pointerMoveRef.current) {
        const dx = pointerMoveRef.current.x - px;
        const dy = pointerMoveRef.current.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          mx = dx / d;
          my = dy / d;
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

      if (dashReqRef.current) {
        dashReqRef.current = false;
        if (dashCooldown <= 0 && !ended) {
          dashFrames = 10;
          dashCooldown = 38;
          invulnFrames = Math.max(invulnFrames, 16);
          dashVx = (mx !== 0 || my !== 0 ? mx : Math.cos(aimAngle)) * 4.8;
          dashVy = (mx !== 0 || my !== 0 ? my : Math.sin(aimAngle)) * 4.8;
          sound.playFlip();
        }
      }

      if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
      if (invulnFrames > 0) invulnFrames = Math.max(0, invulnFrames - dt);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);

      const nextPx = px + (dashFrames > 0 ? dashVx : mx * 1.95) * dt;
      const nextPy = py + (dashFrames > 0 ? dashVy : my * 1.95) * dt;
      if (dashFrames > 0) {
        dashFrames = Math.max(0, dashFrames - dt);
        emitParticles(px, py, '#38bdf8', 1);
      }

      const clampedX = Math.max(WALL + 7, Math.min(ARENA_W - WALL - 7, nextPx));
      const clampedY = Math.max(WALL + 7, Math.min(ARENA_H - WALL - 7, nextPy));
      const blockedX = obstacles.some((o) =>
        rectCircleCollide(clampedX, py, 6, o.x, o.y, o.w, o.h)
      );
      const blockedY = obstacles.some((o) =>
        rectCircleCollide(px, clampedY, 6, o.x, o.y, o.w, o.h)
      );
      if (!blockedX) px = clampedX;
      if (!blockedY) py = clampedY;

      if (enemies.length > 0) {
        let best = enemies[0];
        let bestDist = Infinity;
        for (const e of enemies) {
          const d = Math.hypot(e.x - px, e.y - py);
          if (d < bestDist) {
            bestDist = d;
            best = e;
          }
        }
        aimAngle = Math.atan2(best.y - py, best.x - px);
      } else if (mx !== 0 || my !== 0) {
        aimAngle = Math.atan2(my, mx);
      }

      const wantsAttack = keysRef.current.attack || pointerMoveRef.current !== null;
      const fireDelay = weaponReqRef.current === 'sword' ? 300 : 195;
      if (!ended && wantsAttack && now - lastAttack > fireDelay) {
        lastAttack = now;
        if (weaponReqRef.current === 'sword') {
          sound.playRotate();
          slashes.push({ x: px, y: py, angle: aimAngle, life: 9 });

          for (let i = projectiles.length - 1; i >= 0; i--) {
            const p = projectiles[i];
            if (!p.fromPlayer && Math.hypot(p.x - px, p.y - py) < 28) {
              emitParticles(p.x, p.y, '#fef08a', 3);
              projectiles.splice(i, 1);
            }
          }

          for (const o of obstacles) {
            if (o.kind === 'crate' && Math.hypot(o.x + 7 - px, o.y + 7 - py) < 28) {
              o.hp -= 2;
            }
          }
          for (const e of enemies) {
            if (Math.hypot(e.x - px, e.y - py) < e.radius + 24) {
              e.hp -= 3;
              e.flash = 6;
              dmgTexts.push({ x: e.x, y: e.y - 8, text: '-3', color: '#fde047', life: 22 });
              emitParticles(e.x, e.y, '#fbbf24', 5);
            }
          }
        } else {
          const cost = tier >= 3 ? 3 : 2;
          if (pEnergy >= cost) {
            pEnergy -= cost;
            setEnergy(pEnergy);
            sound.playLaser();

            const angles =
              tier >= 3
                ? [aimAngle - 0.16, aimAngle, aimAngle + 0.16]
                : tier === 2
                  ? [aimAngle - 0.08, aimAngle + 0.08]
                  : [aimAngle];

            for (const ang of angles) {
              projectiles.push({
                x: px + Math.cos(ang) * 8,
                y: py + Math.sin(ang) * 8,
                vx: Math.cos(ang) * 4.2,
                vy: Math.sin(ang) * 4.2,
                fromPlayer: true,
                damage: tier >= 2 ? 2 : 1,
                radius: tier >= 3 ? 3 : 2.5,
                color: tier >= 3 ? '#c084fc' : tier === 2 ? '#38bdf8' : '#fde047',
              });
            }
          } else {
            weaponReqRef.current = 'sword';
            setWeaponMode('sword');
          }
        }
      }

      // Draw pixel pillars & crates
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (o.kind === 'crate' && o.hp <= 0) {
          emitParticles(o.x + 7, o.y + 7, '#d97706', 8);
          pickups.push({
            x: o.x + 7,
            y: o.y + 7,
            kind: Math.random() < 0.35 ? 'potion' : 'energy',
          });
          obstacles.splice(i, 1);
          continue;
        }
        if (o.kind === 'pillar') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, o.h - 6);
        } else {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(o.x + 3, o.y + 6, o.w - 6, 2);
        }
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.x < WALL || p.x > ARENA_W - WALL || p.y < WALL || p.y > ARENA_H - WALL) {
          projectiles.splice(i, 1);
          continue;
        }

        let hitObs = false;
        for (const o of obstacles) {
          if (rectCircleCollide(p.x, p.y, p.radius, o.x, o.y, o.w, o.h)) {
            if (o.kind === 'crate' && p.fromPlayer) o.hp -= 1;
            hitObs = true;
            break;
          }
        }
        if (hitObs) {
          emitParticles(p.x, p.y, '#94a3b8', 3);
          projectiles.splice(i, 1);
          continue;
        }

        const sz = Math.round(p.radius * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.radius), Math.round(p.y - p.radius), sz, sz);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);

        if (p.fromPlayer) {
          let hitEnemy = false;
          for (const e of enemies) {
            if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + p.radius) {
              e.hp -= p.damage;
              e.flash = 5;
              dmgTexts.push({
                x: e.x,
                y: e.y - 8,
                text: `-${p.damage}`,
                color: '#ffffff',
                life: 18,
              });
              onAddScoreRef.current?.(50);
              sound.playClick();
              emitParticles(p.x, p.y, p.color, 4);
              hitEnemy = true;
              break;
            }
          }
          if (hitEnemy) {
            projectiles.splice(i, 1);
          }
        } else if (Math.hypot(p.x - px, p.y - py) < 5 + p.radius) {
          projectiles.splice(i, 1);
          damagePlayer();
        }
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.flash > 0) e.flash -= dt;

        if (e.hp <= 0) {
          emitParticles(e.x, e.y, '#facc15', 10);
          sound.playExplosion();
          onAddScoreRef.current?.(e.kind === 'boss' ? 1500 : 250);
          pickups.push({
            x: e.x,
            y: e.y,
            kind: Math.random() < 0.28 ? 'potion' : 'energy',
          });
          enemies.splice(i, 1);
          setEnemiesLeft(enemies.length);

          if (enemies.length === 0) {
            sound.playLineClear();
            portalOpen = true;
            if (currentRoom < totalRooms) {
              chest = { x: ARENA_W / 2, y: ARENA_H / 2 - 6, opened: false };
              showBanner(`1-${currentRoom} CLEAR! OPEN CHEST & ENTER PORTAL`);
            } else {
              ended = true;
              onAddScoreRef.current?.(2000);
              sound.playVictory();
              showBanner('DUNGEON CLEARED! FINAL LETTER UNLOCKED!');
              setTimeout(() => setStatus('won'), 1400);
            }
          }
          continue;
        }

        const dirToPlayer = Math.atan2(py - e.y, px - e.x);
        if (e.kind === 'slime') {
          e.x += (Math.cos(dirToPlayer) * 0.55 + e.vx * 0.25) * dt;
          e.y += (Math.sin(dirToPlayer) * 0.55 + e.vy * 0.25) * dt;
        } else if (e.kind === 'boss') {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.x < WALL + 20 || e.x > ARENA_W - WALL - 20) e.vx *= -1;
          if (e.y < WALL + 20 || e.y > ARENA_H * 0.55) e.vy *= -1;
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.x < WALL + 12 || e.x > ARENA_W - WALL - 12) e.vx *= -1;
          if (e.y < WALL + 12 || e.y > ARENA_H - WALL - 20) e.vy *= -1;
        }

        e.fireCd -= dt;
        if (e.fireCd <= 0 && !ended) {
          if (e.kind === 'slime') {
            e.fireCd = 95;
          } else if (e.kind === 'goblin' || e.kind === 'skeleton') {
            e.fireCd = 95;
            projectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(dirToPlayer) * 1.25,
              vy: Math.sin(dirToPlayer) * 1.25,
              fromPlayer: false,
              damage: 1,
              radius: 2.5,
              color: '#fb923c',
            });
          } else if (e.kind === 'mage') {
            e.fireCd = 115;
            for (const off of [-0.25, 0, 0.25]) {
              projectiles.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(dirToPlayer + off) * 1.2,
                vy: Math.sin(dirToPlayer + off) * 1.2,
                fromPlayer: false,
                damage: 1,
                radius: 2.5,
                color: '#c084fc',
              });
            }
          } else if (e.kind === 'boss') {
            e.fireCd = 78;
            for (let k = 0; k < 8; k++) {
              const a = (Math.PI * 2 * k) / 8 + now * 0.001;
              projectiles.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(a) * 1.35,
                vy: Math.sin(a) * 1.35,
                fromPlayer: false,
                damage: 1,
                radius: 3,
                color: '#f43f5e',
              });
            }
          }
        }

        if (Math.hypot(e.x - px, e.y - py) < e.radius + 6) {
          damagePlayer();
        }

        drawEnemy(e, now);
      }

      // Pixel Treasure Chest
      if (chest) {
        const cx = Math.round(chest.x);
        const cy = Math.round(chest.y);
        ctx.fillStyle = chest.opened ? '#78350f' : '#b45309';
        ctx.fillRect(cx - 8, cy - 6, 16, 11);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - 8, cy - 6, 16, 2);
        ctx.fillRect(cx - 2, cy - 2, 4, 4);

        if (!chest.opened && Math.hypot(px - chest.x, py - chest.y) < 18) {
          chest.opened = true;
          sound.playVictory();
          onAddScoreRef.current?.(300);
          emitParticles(chest.x, chest.y, '#fde047', 12);
          pickups.push({ x: chest.x - 14, y: chest.y + 10, kind: 'potion' });
          pickups.push({ x: chest.x + 14, y: chest.y + 10, kind: 'upgrade' });
        }
      }

      // Pixel Blue Portal
      if (portalOpen && currentRoom < totalRooms) {
        const pulse = Math.round(10 + Math.sin(now * 0.008) * 1.5);
        const px0 = Math.round(portalPos.x);
        const py0 = Math.round(portalPos.y);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(px0 - pulse, py0 - pulse, pulse * 2, pulse * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px0 - pulse + 2, py0 - pulse + 2, pulse * 2 - 4, pulse * 2 - 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px0 - 4, py0 - 4, 8, 8);

        if (Math.hypot(px - portalPos.x, py - portalPos.y) < 16) {
          sound.playInsertCoin();
          currentRoom += 1;
          generateRoom(currentRoom);
        }
      }

      // Pixel Pickups
      for (let i = pickups.length - 1; i >= 0; i--) {
        const pk = pickups[i];
        const d = Math.hypot(px - pk.x, py - pk.y);
        if (d < 46) {
          pk.x += (px - pk.x) * 0.12 * dt;
          pk.y += (py - pk.y) * 0.12 * dt;
        }
        const ix = Math.round(pk.x);
        const iy = Math.round(pk.y);
        if (pk.kind === 'potion') {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ix - 3, iy - 2, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ix - 1, iy - 4, 2, 2);
        } else if (pk.kind === 'upgrade') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ix - 3, iy - 3, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ix - 1, iy - 1, 2, 2);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ix - 2, iy - 2, 4, 4);
        }

        if (d < 13) {
          onAddScoreRef.current?.(120);
          if (pk.kind === 'potion') {
            pHp = Math.min(MAX_HP, pHp + 3);
            setHp(pHp);
            sound.playHeart();
          } else if (pk.kind === 'energy') {
            pEnergy = Math.min(MAX_ENERGY, pEnergy + 28);
            setEnergy(pEnergy);
            sound.playCatch();
          } else if (pk.kind === 'upgrade') {
            tier = Math.min(3, tier + 1);
            setWeaponTier(tier);
            pEnergy = Math.min(MAX_ENERGY, pEnergy + 40);
            setEnergy(pEnergy);
            sound.playLineClear();
            showBanner(tier === 2 ? 'TWIN BLASTER!' : 'TRI-STAR STAFF!');
          }
          pickups.splice(i, 1);
        }
      }

      for (let i = slashes.length - 1; i >= 0; i--) {
        const sl = slashes[i];
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${sl.life / 9})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, 22, sl.angle - 1.0, sl.angle + 1.0);
        ctx.stroke();
        ctx.restore();
        sl.life -= dt;
        if (sl.life <= 0) slashes.splice(i, 1);
      }

      drawKnightPlayer(px, py, now);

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
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }

      ctx.font = 'bold 6px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      for (let i = dmgTexts.length - 1; i >= 0; i--) {
        const dtItem = dmgTexts[i];
        dtItem.y -= 0.4 * dt;
        dtItem.life -= dt;
        if (dtItem.life <= 0) {
          dmgTexts.splice(i, 1);
          continue;
        }
        ctx.fillStyle = dtItem.color;
        ctx.fillText(dtItem.text, Math.round(dtItem.x), Math.round(dtItem.y));
      }

      if (hurtFlash > 0) {
        ctx.strokeStyle = `rgba(244, 63, 94, ${hurtFlash / 12})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(0, 0, ARENA_W, ARENA_H);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [totalRooms, resetTick]);

  const handleRestart = () => {
    sound.playClick();
    setRoom(1);
    setHp(MAX_HP);
    setShield(MAX_SHIELD);
    setEnergy(MAX_ENERGY);
    setWeaponTier(1);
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

        <div className="font-pixel text-[10px] sm:text-xs text-cyan-300">
          STAGE 6 · SOUL KNIGHT (1-{room}/{totalRooms})
        </div>

        <div className="font-mono-hud text-xs text-amber-300 font-bold">
          {enemiesLeft > 0 ? `${enemiesLeft} FOES` : 'PORTAL OPEN!'}
        </div>
      </header>

      {/* Soul Knight Pixel Status Bars */}
      <div className="w-full max-w-[520px] mt-2 rounded-xl bg-slate-950/90 border border-slate-800 px-4 py-2.5 grid grid-cols-3 gap-3">
        <div>
          <div className="flex items-center justify-between text-[10px] font-pixel text-rose-300 mb-1">
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3 h-3 fill-current" />
              HP
            </span>
            <span>{hp}/{MAX_HP}</span>
          </div>
          <div className="w-full h-2.5 rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all duration-150"
              style={{ width: `${(hp / MAX_HP) * 100}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[10px] font-pixel text-slate-300 mb-1">
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3 h-3" />
              ARMOR
            </span>
            <span>{shield}/{MAX_SHIELD}</span>
          </div>
          <div className="w-full h-2.5 rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-slate-300 transition-all duration-150"
              style={{ width: `${(shield / MAX_SHIELD) * 100}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[10px] font-pixel text-sky-300 mb-1">
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3 h-3" />
              MANA
            </span>
            <span>{energy}</span>
          </div>
          <div className="w-full h-2.5 rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${(energy / MAX_ENERGY) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Crisp Low-Res Pixelated Dungeon Canvas */}
      <div className="relative my-3 w-full max-w-[520px]">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            pointerMoveRef.current = {
              x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
              y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
            };
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') {
              const rect = e.currentTarget.getBoundingClientRect();
              pointerMoveRef.current = {
                x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
                y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
              };
            }
          }}
          onPointerUp={() => {
            pointerMoveRef.current = null;
          }}
          onPointerLeave={() => {
            pointerMoveRef.current = null;
          }}
          className="w-full aspect-[260/220] pixelated rounded-2xl border-2 border-cyan-400/60 shadow-[0_0_40px_rgba(34,211,238,0.2)] touch-none cursor-crosshair"
        />

        {roomBanner && status === 'playing' && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-slate-950/90 border border-cyan-400/80 font-pixel text-[9px] sm:text-[11px] text-cyan-200 whitespace-nowrap">
            {roomBanner}
          </div>
        )}

        {status !== 'playing' && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border-2 border-amber-400/80">
            {status === 'won' ? (
              <>
                <Sparkles className="w-9 h-9 text-amber-300 mb-3" />
                <div className="font-pixel text-xs text-cyan-300 mb-2">
                  ALL {totalRooms} DUNGEON ROOMS CLEARED!
                </div>
                <p className="text-sm sm:text-base text-amber-100 leading-relaxed max-w-sm mb-6">
                  The Dark Grand Knight fell, and the sealed letter appeared!
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playVictory();
                      onComplete();
                    }}
                    className="px-6 py-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-pixel text-xs cursor-pointer shadow-[0_0_24px_rgba(244,63,94,0.5)]"
                  >
                    Open Full Letter →
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Dungeon</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="font-pixel text-sm text-rose-400 mb-2">FALLEN IN THE DUNGEON!</div>
                <p className="text-sm text-slate-300 mb-5">
                  Use Sword (Q) to slice enemy bullets and let your Armor Shield recharge!
                </p>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
                >
                  Retry From Room 1-1
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* 2-Weapon Soul Knight Slot + Attack + Skill Dash */}
      <div className="w-full max-w-[520px] flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => switchWeapon()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-pixel text-amber-300 cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            <span>
              {weaponMode === 'blaster'
                ? weaponTier >= 3
                  ? '[2] STAFF (3⚡)'
                  : weaponTier === 2
                    ? '[2] TWIN GUN (2⚡)'
                    : '[2] BAD PISTOL (2⚡)'
                : '[1] KNIGHT SWORD (0⚡)'}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={() => (keysRef.current.attack = true)}
            onPointerUp={() => (keysRef.current.attack = false)}
            onPointerLeave={() => (keysRef.current.attack = false)}
            className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-pixel text-xs cursor-pointer"
          >
            ATTACK (Space)
          </button>

          <button
            type="button"
            onClick={() => {
              dashReqRef.current = true;
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>SKILL DASH</span>
          </button>
        </div>
        <p className="text-center text-xs text-slate-400">
          WASD / Drag to move · Space to shoot/slash · Q to swap Weapon · Enter Portal after Chest!
        </p>
      </div>
    </div>
  );
};
