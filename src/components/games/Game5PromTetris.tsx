import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  Repeat,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { LetterConfig } from '../../config/letterConfig';
import { sound } from '../../utils/sound';

interface Game5Props {
  config: LetterConfig;
  onAddScore?: (pts: number) => void;
  onComplete: () => void;
  onBack: () => void;
}

const COLS = 10;
const ROWS = 16;
const CELL = 30;

type PieceKey = 'I' | 'O' | 'T' | 'L' | 'J' | 'S' | 'Z';

const PIECE_COLORS: Record<PieceKey, string> = {
  I: '#38bdf8',
  O: '#facc15',
  T: '#c084fc',
  L: '#fb923c',
  J: '#60a5fa',
  S: '#4ade80',
  Z: '#f43f5e',
};

const SHAPES: Record<PieceKey, number[][]> = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
};

function createSevenBag(): PieceKey[] {
  const bag: PieceKey[] = ['I', 'O', 'T', 'L', 'J', 'S', 'Z'];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function rotateMatrix(mat: number[][]): number[][] {
  const rows = mat.length;
  const cols = mat[0].length;
  const res: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      res[c][rows - 1 - r] = mat[r][c];
    }
  }
  return res;
}

function drawMiniPiece(canvas: HTMLCanvasElement | null, key: PieceKey | null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!key) return;
  const shape = SHAPES[key];
  const color = PIECE_COLORS[key];
  const size = 15;
  const offX = (canvas.width - shape[0].length * size) / 2;
  const offY = (canvas.height - shape.length * size) / 2;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[0].length; c++) {
      if (!shape[r][c]) continue;
      const px = Math.round(offX + c * size);
      const py = Math.round(offY + r * size);
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(px + 1, py + 1, size - 2, 3);
    }
  }
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface PopCell {
  r: number;
  c: number;
  timer: number;
}

export const Game5PromTetris: React.FC<Game5Props> = ({
  config,
  onAddScore,
  onComplete,
  onBack,
}) => {
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([null, null, null]);
  const onAddScoreRef = useRef(onAddScore);
  onAddScoreRef.current = onAddScore;

  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [levelLines, setLevelLines] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [phrasesUnlocked, setPhrasesUnlocked] = useState(0);
  const [boardPop, setBoardPop] = useState(false);
  const [showFinalePrompt, setShowFinalePrompt] = useState(false);

  const swipeStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastStepX: number;
    lastStepY: number;
    startTime: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastStepX: 0,
    lastStepY: 0,
    startTime: 0,
    moved: false,
  });

  const actionRef = useRef<{
    move: (dx: number) => void;
    rotate: () => void;
    softDrop: () => void;
    hardDrop: () => void;
    hold: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = boardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grid: (string | null)[][] = Array.from({ length: ROWS }, () =>
      Array<string | null>(COLS).fill(null)
    );

    let bag: PieceKey[] = createSevenBag();
    const pullPiece = (): PieceKey => {
      if (bag.length === 0) bag = createSevenBag();
      return bag.pop() as PieceKey;
    };

    let currentKey: PieceKey = pullPiece();
    let currentMat = SHAPES[currentKey].map((r) => [...r]);
    let curX = Math.floor((COLS - currentMat[0].length) / 2);
    let curY = 0;
    let holdKey: PieceKey | null = null;
    let canHold = true;
    const nextQueue: PieceKey[] = [pullPiece(), pullPiece(), pullPiece()];

    let currentLevel: 1 | 2 | 3 = 1;
    let linesInLevel = 0;
    let unlockedStage = 0;
    let paused = false;
    let animId = 0;
    let lastDrop = performance.now();
    const startTime = performance.now();

    const particles: BurstParticle[] = [];
    const popCells: PopCell[] = [];
    let clearingRows: { row: number; timer: number }[] = [];

    const syncSidePreviews = () => {
      drawMiniPiece(holdCanvasRef.current, holdKey);
      nextQueue.forEach((k, idx) => drawMiniPiece(nextCanvasRefs.current[idx], k));
    };
    syncSidePreviews();

    const collides = (x: number, y: number, mat: number[][]) => {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[0].length; c++) {
          if (!mat[r][c]) continue;
          const gx = x + c;
          const gy = y + r;
          if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
          if (gy >= 0 && grid[gy][gx] !== null) return true;
        }
      }
      return false;
    };

    const spawnNext = () => {
      currentKey = nextQueue.shift() || pullPiece();
      nextQueue.push(pullPiece());
      currentMat = SHAPES[currentKey].map((r) => [...r]);
      curX = Math.floor((COLS - currentMat[0].length) / 2);
      curY = 0;
      canHold = true;
      syncSidePreviews();

      // If topped out, cleanly reset upper rows so the player never gets permanently softlocked
      if (collides(curX, curY, currentMat)) {
        for (let r = 0; r < ROWS; r++) grid[r].fill(null);
      }
    };

    const emitRowExplosion = (rowIdx: number) => {
      for (let c = 0; c < COLS; c++) {
        const colColor = grid[rowIdx][c] || '#fde047';
        const cx = c * CELL + CELL / 2;
        const cy = rowIdx * CELL + CELL / 2;
        for (let k = 0; k < 4; k++) {
          particles.push({
            x: cx,
            y: cy,
            vx: (Math.random() - 0.5) * 6.5,
            vy: -1.5 - Math.random() * 4.5,
            life: 0,
            maxLife: 24 + Math.random() * 14,
            color: k === 0 ? '#ffffff' : colColor,
            size: 4 + Math.floor(Math.random() * 4),
          });
        }
      }
    };

    const triggerBoardBounce = () => {
      setBoardPop(true);
      setTimeout(() => setBoardPop(false), 180);
    };

    const lockPiece = () => {
      if (paused) return;
      const color = PIECE_COLORS[currentKey];
      for (let r = 0; r < currentMat.length; r++) {
        for (let c = 0; c < currentMat[0].length; c++) {
          if (!currentMat[r][c]) continue;
          const gy = curY + r;
          const gx = curX + c;
          if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
            grid[gy][gx] = color;
            popCells.push({ r: gy, c: gx, timer: 14 });
          }
        }
      }
      sound.playDrop();

      // Accurate Tetris rule: ONLY pop/clear rows when all 10 cells are completely filled!
      const rowsToClear: number[] = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every((cell) => cell !== null)) {
          rowsToClear.push(r);
        }
      }

      if (rowsToClear.length > 0) {
        sound.playLineClear();
        triggerBoardBounce();
        rowsToClear.forEach((r) => {
          emitRowExplosion(r);
          clearingRows.push({ row: r, timer: 12 });
        });

        rowsToClear.sort((a, b) => a - b);
        for (let i = rowsToClear.length - 1; i >= 0; i--) {
          const r = rowsToClear[i];
          grid.splice(r, 1);
          grid.unshift(Array<string | null>(COLS).fill(null));
        }

        const clearedNow = rowsToClear.length;
        linesInLevel += clearedNow;
        const pts = clearedNow * 500;
        setScore((s) => s + pts);
        onAddScoreRef.current?.(pts);

        if (currentLevel === 1 && linesInLevel >= 3) {
          currentLevel = 2;
          linesInLevel = 0;
          setLevel(2);
          setLevelLines(0);
        } else if (currentLevel === 2 && linesInLevel >= 3) {
          currentLevel = 3;
          linesInLevel = 0;
          setLevel(3);
          setLevelLines(0);
        } else if (currentLevel === 3) {
          unlockedStage = Math.min(3, linesInLevel);
          setPhrasesUnlocked(unlockedStage);
          setLevelLines(Math.min(3, linesInLevel));
          if (linesInLevel >= 3) {
            paused = true;
            onAddScoreRef.current?.(800);
            sound.playVictory();
            setTimeout(() => setShowFinalePrompt(true), 1200);
          }
        } else {
          setLevelLines(linesInLevel);
        }
      } else {
        setScore((s) => s + 50);
        onAddScoreRef.current?.(50);
      }

      if (!paused) {
        spawnNext();
      }
    };

    actionRef.current = {
      move: (dx: number) => {
        if (paused) return;
        if (!collides(curX + dx, curY, currentMat)) {
          curX += dx;
          sound.playClick();
        }
      },
      rotate: () => {
        if (paused) return;
        const rotated = rotateMatrix(currentMat);
        for (const k of [0, -1, 1, -2, 2]) {
          if (!collides(curX + k, curY, rotated)) {
            currentMat = rotated;
            curX += k;
            sound.playRotate();
            return;
          }
        }
      },
      softDrop: () => {
        if (paused) return;
        if (!collides(curX, curY + 1, currentMat)) {
          curY += 1;
        } else {
          lockPiece();
        }
      },
      hardDrop: () => {
        if (paused) return;
        while (!collides(curX, curY + 1, currentMat)) {
          curY += 1;
        }
        lockPiece();
      },
      hold: () => {
        if (paused || !canHold) return;
        sound.playFlip();
        if (holdKey === null) {
          holdKey = currentKey;
          spawnNext();
        } else {
          const temp = holdKey;
          holdKey = currentKey;
          currentKey = temp;
          currentMat = SHAPES[currentKey].map((r) => [...r]);
          curX = Math.floor((COLS - currentMat[0].length) / 2);
          curY = 0;
        }
        canHold = false;
        syncSidePreviews();
      },
    };

    const drawBlock = (
      gx: number,
      gy: number,
      color: string,
      alpha = 1,
      scaleBonus = 0,
      flashWhite = false
    ) => {
      const pad = 1 - scaleBonus;
      const px = gx * CELL + pad;
      const py = gy * CELL + pad;
      const sz = CELL - pad * 2;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = flashWhite ? '#ffffff' : color;
      ctx.fillRect(px, py, sz, sz);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(px, py, sz, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(px, py + sz - 4, sz, 4);
      ctx.globalAlpha = 1;
    };

    const render = (now: number) => {
      setElapsedSec(Math.floor((now - startTime) / 1000));

      const dropInterval = currentLevel === 1 ? 850 : currentLevel === 2 ? 720 : 620;
      if (!paused && now - lastDrop > dropInterval) {
        lastDrop = now;
        if (!collides(curX, curY + 1, currentMat)) {
          curY += 1;
        } else {
          lockPiece();
        }
      }

      ctx.fillStyle = '#070b18';
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      ctx.strokeStyle = 'rgba(51, 65, 85, 0.36)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * CELL, 0);
        ctx.lineTo(c * CELL, ROWS * CELL);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL);
        ctx.lineTo(COLS * CELL, r * CELL);
        ctx.stroke();
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const color = grid[r][c];
          if (!color) continue;
          const popIdx = popCells.findIndex((p) => p.r === r && p.c === c);
          let bonus = 0;
          let flash = false;
          if (popIdx !== -1) {
            const p = popCells[popIdx];
            bonus = (p.timer / 14) * 3.5;
            flash = p.timer > 10;
            p.timer -= 1;
            if (p.timer <= 0) popCells.splice(popIdx, 1);
          }
          drawBlock(c, r, color, 1, bonus, flash);
        }
      }

      if (!paused) {
        let ghostY = curY;
        while (!collides(curX, ghostY + 1, currentMat)) {
          ghostY += 1;
        }
        for (let r = 0; r < currentMat.length; r++) {
          for (let c = 0; c < currentMat[0].length; c++) {
            if (!currentMat[r][c]) continue;
            drawBlock(curX + c, ghostY + r, PIECE_COLORS[currentKey], 0.22);
            drawBlock(curX + c, curY + r, PIECE_COLORS[currentKey], 1);
          }
        }
      }

      for (let i = clearingRows.length - 1; i >= 0; i--) {
        const cr = clearingRows[i];
        ctx.fillStyle = `rgba(255, 255, 255, ${(cr.timer / 12) * 0.7})`;
        ctx.fillRect(0, cr.row * CELL, COLS * CELL, CELL);
        cr.timer -= 1;
        if (cr.timer <= 0) clearingRows.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.18;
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

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const act = actionRef.current;
      if (!act) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        act.move(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        act.move(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        act.rotate();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        act.softDrop();
      } else if (e.key === ' ') {
        e.preventDefault();
        act.hardDrop();
      } else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') {
        e.preventDefault();
        act.hold();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    swipeStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastStepX: e.clientX,
      lastStepY: e.clientY,
      startTime: performance.now(),
      moved: false,
    };
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = swipeStateRef.current;
    if (!st.active || !actionRef.current) return;

    const dx = e.clientX - st.lastStepX;
    const dy = e.clientY - st.lastStepY;

    if (Math.abs(e.clientX - st.startX) > 10 || Math.abs(e.clientY - st.startY) > 10) {
      st.moved = true;
    }

    if (dx >= 26) {
      actionRef.current.move(1);
      st.lastStepX = e.clientX;
    } else if (dx <= -26) {
      actionRef.current.move(-1);
      st.lastStepX = e.clientX;
    }

    if (dy >= 28) {
      actionRef.current.softDrop();
      st.lastStepY = e.clientY;
    }
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = swipeStateRef.current;
    if (!st.active || !actionRef.current) return;
    st.active = false;

    const totalDy = e.clientY - st.startY;
    const elapsed = performance.now() - st.startTime;

    if (!st.moved) {
      actionRef.current.rotate();
    } else if (totalDy > 65 && elapsed < 260) {
      actionRef.current.hardDrop();
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const phraseParts = [
    config.game5.gridLines.bottom,
    config.game5.gridLines.middle,
    config.game5.gridLines.top,
  ];

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col items-center justify-between px-3 sm:px-6 py-4 max-w-5xl mx-auto">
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

        <div className="font-pixel text-[10px] sm:text-xs text-purple-300 text-center">
          STAGE 5 · LVL {level}/3 ({levelLines}/3 FULL LINES)
        </div>

        <div className="font-mono-hud text-xs text-amber-300 font-bold whitespace-nowrap">
          {String(score).padStart(5, '0')}
        </div>
      </header>

      {/* Clean Phrase Progress Strip ABOVE the board (never blocks any falling blocks!) */}
      <div className="w-full max-w-[360px] mt-2 rounded-xl bg-slate-950/90 border border-purple-500/40 px-3 py-2 flex items-center justify-center gap-2 flex-wrap">
        {phraseParts.map((part, idx) => (
          <span
            key={idx}
            className={`font-pixel text-[10px] ${
              idx < phrasesUnlocked ? 'text-amber-300' : 'text-slate-700'
            }`}
          >
            {idx < phrasesUnlocked ? part : '••••'}
          </span>
        ))}
      </div>

      {/* Classic Tetris Cabinet Layout */}
      <main className="my-auto py-2 flex items-start justify-center gap-3 sm:gap-5">
        <div className="hidden sm:flex flex-col gap-3 w-32">
          <div className="rounded-xl bg-slate-900/90 border-2 border-slate-700 p-3 text-center">
            <div className="font-pixel text-[9px] text-sky-300 mb-2">HOLD</div>
            <canvas ref={holdCanvasRef} width={76} height={46} className="mx-auto" />
          </div>

          <div className="rounded-xl bg-slate-900/90 border-2 border-slate-700 p-3 space-y-2.5">
            <div>
              <div className="font-pixel text-[8px] text-slate-400">TIME</div>
              <div className="font-mono-hud text-sm text-white font-bold mt-0.5">
                {formatTime(elapsedSec)}
              </div>
            </div>
            <div>
              <div className="font-pixel text-[8px] text-slate-400">LEVEL</div>
              <div className="font-mono-hud text-sm text-emerald-300 font-bold mt-0.5">
                {level} / 3
              </div>
            </div>
            <div>
              <div className="font-pixel text-[8px] text-slate-400">SCORE</div>
              <div className="font-mono-hud text-sm text-amber-300 font-bold mt-0.5">
                {String(score).padStart(5, '0')}
              </div>
            </div>
          </div>
        </div>

        {/* Clean Unobstructed Tetris Playfield */}
        <div
          className={`relative transition-transform duration-150 ${
            boardPop ? 'scale-[1.02]' : 'scale-100'
          }`}
        >
          <canvas
            ref={boardCanvasRef}
            width={COLS * CELL}
            height={ROWS * CELL}
            onPointerDown={handleBoardPointerDown}
            onPointerMove={handleBoardPointerMove}
            onPointerUp={handleBoardPointerUp}
            onPointerCancel={handleBoardPointerUp}
            className="w-[300px] sm:w-[320px] md:w-[330px] rounded-2xl border-4 border-sky-400/75 bg-[#070b18] shadow-[0_0_45px_rgba(56,189,248,0.24)] touch-none cursor-grab active:cursor-grabbing"
          />

          {showFinalePrompt && (
            <div className="absolute inset-0 rounded-2xl bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border-2 border-amber-400">
              <Sparkles className="w-9 h-9 text-amber-300 mb-2" />
              <div className="font-pixel text-[10px] text-emerald-300 mb-2">
                ALL 3 LEVELS COMPLETE!
              </div>
              <p className="font-pixel text-sm sm:text-base text-amber-200 leading-relaxed mb-5">
                "{config.game5.fullLine}"
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playInsertCoin();
                  onComplete();
                }}
                className="px-6 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-pixel text-xs cursor-pointer shadow-[0_0_24px_rgba(34,211,238,0.5)]"
              >
                Next: Soul Knight →
              </button>
            </div>
          )}
        </div>

        <div className="hidden sm:flex flex-col gap-3 w-32">
          <div className="rounded-xl bg-slate-900/90 border-2 border-slate-700 p-3 text-center">
            <div className="font-pixel text-[9px] text-amber-300 mb-2">NEXT</div>
            <div className="flex flex-col gap-2 items-center">
              {[0, 1, 2].map((i) => (
                <canvas
                  key={i}
                  ref={(el) => {
                    nextCanvasRefs.current[i] = el;
                  }}
                  width={76}
                  height={42}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/90 border-2 border-slate-700 p-3">
            <div className="font-pixel text-[8px] text-slate-400">CLEAR RULE</div>
            <div className="text-[11px] text-slate-300 mt-1">Fill full 10-block rows!</div>
          </div>
        </div>
      </main>

      <div className="w-full max-w-md flex flex-col gap-2">
        <div className="grid grid-cols-6 gap-1.5 sm:max-w-sm sm:mx-auto">
          <button
            type="button"
            onClick={() => actionRef.current?.move(-1)}
            className="py-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center active:bg-slate-700 cursor-pointer"
            aria-label="Move Left"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => actionRef.current?.rotate()}
            className="py-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center active:bg-slate-700 cursor-pointer"
            aria-label="Rotate"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => actionRef.current?.softDrop()}
            className="py-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center active:bg-slate-700 cursor-pointer"
            aria-label="Soft Drop"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => actionRef.current?.hardDrop()}
            className="py-3 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center active:scale-95 cursor-pointer"
            aria-label="Hard Drop"
          >
            <ChevronsDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => actionRef.current?.move(1)}
            className="py-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center active:bg-slate-700 cursor-pointer"
            aria-label="Move Right"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => actionRef.current?.hold()}
            className="py-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center active:bg-slate-700 cursor-pointer text-sky-300"
            aria-label="Hold Piece"
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Fill all 10 blocks in a row to pop! Swipe left/right, tap to rotate, flick down to drop
        </p>
      </div>
    </div>
  );
};
