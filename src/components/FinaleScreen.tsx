import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, PartyPopper, RotateCcw } from 'lucide-react';
import { LetterConfig } from '../config/letterConfig';
import { sound } from '../utils/sound';
import { SpriteKey } from '../utils/sprites';
import { CutoutSprite } from './CutoutSprite';
import { PixelEnvelope, PixelHeart } from './PixelArtDecor';

interface FinaleScreenProps {
  config: LetterConfig;
  highScore: number;
  onReplayAll: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface PetBubble {
  id: number;
  x: number;
  y: number;
  text: string;
}

export const FinaleScreen: React.FC<FinaleScreenProps> = ({
  config,
  highScore,
  onReplayAll,
}) => {
  const [accepted, setAccepted] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<PetBubble[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const colors = ['#f43f5e', '#fbbf24', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const confetti: ConfettiPiece[] = Array.from({ length: 90 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.6,
      vy: 1.5 + Math.random() * 2.3,
      size: 5 + Math.floor(Math.random() * 5),
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.12,
    }));

    const fireworks: FireworkParticle[] = [];
    let lastBurst = 0;

    const spawnBurst = (bx: number, by: number) => {
      const burstColors = [
        colors[Math.floor(Math.random() * colors.length)],
        '#fef08a',
        '#ffffff',
      ];
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.15;
        const speed = 1.8 + Math.random() * 4.5;
        fireworks.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 45 + Math.random() * 25,
          color: burstColors[i % burstColors.length],
          size: 3 + Math.floor(Math.random() * 3),
        });
      }
    };

    if (accepted) {
      spawnBurst(width * 0.25, height * 0.3);
      spawnBurst(width * 0.75, height * 0.28);
    }

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const c of confetti) {
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vRot;
        if (c.y > height + 15) {
          c.y = -15;
          c.x = Math.random() * width;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.65);
        ctx.restore();
      }

      if (accepted) {
        if (now - lastBurst > 780) {
          lastBurst = now;
          spawnBurst(
            width * (0.15 + Math.random() * 0.7),
            height * (0.15 + Math.random() * 0.4)
          );
          sound.playFirework();
        }

        for (let i = fireworks.length - 1; i >= 0; i--) {
          const fw = fireworks[i];
          fw.x += fw.vx;
          fw.y += fw.vy;
          fw.vy += 0.055;
          fw.life += 1;
          if (fw.life >= fw.maxLife) {
            fireworks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = 1 - fw.life / fw.maxLife;
          ctx.fillStyle = fw.color;
          ctx.fillRect(Math.round(fw.x), Math.round(fw.y), fw.size, fw.size);
          ctx.globalAlpha = 1;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [accepted]);

  const notifyTelegram = async (choiceLabel: string) => {
    if (!config.telegram?.enabled) return;
    const endpoint = (config.telegram.endpointUrl || '/api/telegram').trim();
    if (!endpoint) return;
    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          choice: choiceLabel,
          chatId: (config.telegram.chatId || '').trim(),
          highScore,
        }),
      });
    } catch {
      // Do not interrupt celebration screen if network fails
    }
  };

  const handleAccept = (choiceLabel: string) => {
    sound.playVictory();
    setTimeout(() => sound.playFirework(), 250);
    setSelectedChoice(choiceLabel);
    setAccepted(true);
    void notifyTelegram(choiceLabel);
  };

  const handlePetMascot = (
    kind: 'cat' | 'bird' | 'nana',
    variant: number,
    quote: string,
    e: React.MouseEvent
  ) => {
    if (kind === 'cat') sound.playMeow(variant);
    else if (kind === 'bird') sound.playBirdChirp(variant);
    else sound.playNanaVoice(variant);

    const id = Date.now() + Math.random();
    setBubbles((prev) => [...prev.slice(-8), { id, x: e.clientX, y: e.clientY, text: quote }]);
    setTimeout(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== id));
    }, 1000);
  };

  const validLinks = config.finale.links.filter((l) => l.url && l.url.trim().length > 0);
  const validQrs = config.finale.qrImages.filter((q) => q.imageUrl && q.imageUrl.trim().length > 0);

  const celebrationSprites: {
    sprite: SpriteKey;
    kind: 'cat' | 'bird' | 'nana';
    variant: number;
    quote: string;
    alt: string;
    cls: string;
  }[] = [
    {
      sprite: 'puspinCat',
      kind: 'cat',
      variant: 0,
      quote: 'Meow~ ♥',
      alt: 'Puspin tabby cat',
      cls: 'w-14 h-14 sm:w-18 sm:h-18',
    },
    {
      sprite: 'puspinCalico',
      kind: 'cat',
      variant: 1,
      quote: 'Mrrrow! ✨',
      alt: 'Puspin calico cat',
      cls: 'w-14 h-14 sm:w-18 sm:h-18',
    },
    {
      sprite: 'cockatielBird',
      kind: 'bird',
      variant: 0,
      quote: 'Whee-woo! ♪',
      alt: 'Cockatiel bird',
      cls: 'w-13 h-13 sm:w-17 sm:h-17',
    },
    {
      sprite: 'nanaMain',
      kind: 'nana',
      variant: 0,
      quote: 'Hehe! Molina~ ✨',
      alt: 'Nana cheering',
      cls: 'w-16 h-16 sm:w-20 sm:h-20',
    },
    {
      sprite: 'nanaAlt',
      kind: 'nana',
      variant: 1,
      quote: 'Yay! 🎀',
      alt: 'Chibi Nana cheering',
      cls: 'w-15 h-15 sm:w-19 sm:h-19',
    },
    {
      sprite: 'parrotGreen',
      kind: 'bird',
      variant: 2,
      quote: 'Squawk! ♥',
      alt: 'Green parrot',
      cls: 'w-13 h-13 sm:w-17 sm:h-17',
    },
    {
      sprite: 'puspinOrange',
      kind: 'cat',
      variant: 2,
      quote: 'Purr~ ♥',
      alt: 'Orange kitten',
      cls: 'w-13 h-13 sm:w-17 sm:h-17',
    },
    {
      sprite: 'parrotBlue',
      kind: 'bird',
      variant: 1,
      quote: 'Chirp! ♥',
      alt: 'Blue parrot',
      cls: 'w-13 h-13 sm:w-17 sm:h-17',
    },
  ];

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col items-center justify-between px-4 sm:px-8 py-6 overflow-x-hidden">
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none z-20"
        aria-hidden="true"
      />

      <header className="relative z-30 w-full max-w-4xl flex items-center justify-between pr-14 sm:pr-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onReplayAll();
          }}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 hover:text-white py-1.5 px-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Title</span>
        </button>

        <div className="font-pixel text-[10px] sm:text-xs text-rose-300">
          {accepted ? 'CELEBRATION MODE' : 'THE COMPLETE LETTER'}
        </div>
      </header>

      {/* Pettable Floating / Cheering Mascots Around the Screen */}
      <div className="fixed inset-0 z-10 overflow-hidden pointer-events-none">
        <button
          type="button"
          onClick={(e) => handlePetMascot('bird', 0, 'Whee-woo! ♪', e)}
          aria-label="Pet cockatiel bird"
          className={`pointer-events-auto cursor-pointer absolute top-[12%] left-[4%] sm:left-[8%] ${
            accepted ? 'animate-bounce' : 'animate-float-slow'
          }`}
        >
          <CutoutSprite
            sprite="cockatielBird"
            config={config}
            alt="Flying cockatiel bird"
            className="w-16 h-16 sm:w-22 sm:h-22"
          />
        </button>

        <button
          type="button"
          onClick={(e) => handlePetMascot('cat', 3, 'Mew! ♥', e)}
          aria-label="Pet tuxedo Puspin cat"
          className={`pointer-events-auto cursor-pointer hidden md:block absolute top-[45%] left-[3%] ${
            accepted ? 'animate-bounce' : 'animate-float-reverse'
          }`}
        >
          <CutoutSprite
            sprite="puspinBlackWhite"
            config={config}
            alt="Floating tuxedo Puspin cat"
            className="w-20 h-20 -scale-x-100"
          />
        </button>

        <button
          type="button"
          onClick={(e) => handlePetMascot('nana', 0, 'Hehe! Molina~ ✨', e)}
          aria-label="Pet Nana"
          className={`pointer-events-auto cursor-pointer absolute top-[13%] right-[4%] sm:right-[8%] ${
            accepted ? 'animate-bounce' : 'animate-float-reverse'
          }`}
        >
          <CutoutSprite
            sprite="nanaMain"
            config={config}
            alt="Nana cheering"
            className="w-20 h-20 sm:w-26 sm:h-26"
          />
        </button>

        <button
          type="button"
          onClick={(e) => handlePetMascot('bird', 2, 'Squawk-chirp! ✨', e)}
          aria-label="Pet green parrot"
          className={`pointer-events-auto cursor-pointer hidden md:block absolute top-[46%] right-[4%] ${
            accepted ? 'animate-bounce' : 'animate-float-slow'
          }`}
        >
          <CutoutSprite
            sprite="parrotGreen"
            config={config}
            alt="Tropical green parrot"
            className="w-20 h-20 -scale-x-100"
          />
        </button>

        <button
          type="button"
          onClick={(e) => handlePetMascot('cat', 1, 'Mrrrow! ♥', e)}
          aria-label="Pet calico Puspin cat"
          className={`pointer-events-auto cursor-pointer hidden md:block absolute bottom-[8%] left-[7%] ${
            accepted ? 'animate-bounce' : 'animate-float-reverse'
          }`}
        >
          <CutoutSprite
            sprite="puspinCalico"
            config={config}
            alt="Bouncing Puspin cat"
            className="w-22 h-22"
          />
        </button>

        <button
          type="button"
          onClick={(e) => handlePetMascot('nana', 1, 'Nana is ready! 🎀', e)}
          aria-label="Pet chibi Nana"
          className={`pointer-events-auto cursor-pointer hidden md:block absolute bottom-[8%] right-[7%] ${
            accepted ? 'animate-bounce' : 'animate-float-slow'
          }`}
        >
          <CutoutSprite
            sprite="nanaAlt"
            config={config}
            alt="Chibi Nana cheering"
            className="w-22 h-22"
          />
        </button>
      </div>

      {/* Main Letter Card or Fireworks Celebration */}
      <main className="relative z-30 my-6 w-full max-w-2xl">
        {!accepted ? (
          <div className="rounded-3xl bg-[#fff8e8] text-slate-900 border-4 border-amber-400 p-6 sm:p-9 shadow-[0_0_60px_rgba(251,191,36,0.38)] text-center space-y-5">
            <div className="flex items-center justify-center gap-3">
              <PixelEnvelope className="w-10 h-8" sealed />
              <span className="font-pixel text-xs sm:text-sm text-rose-600">
                {config.finale.heading}
              </span>
              <PixelHeart className="w-6 h-6" />
            </div>

            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 px-5 py-6 sm:px-8 sm:py-7 space-y-4">
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                "{config.game1.fullLine} — {config.game3.fullLine}"
              </p>

              {config.finale.extraMessage && config.finale.extraMessage.trim().length > 0 && (
                <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap text-left sm:text-center bg-white/70 rounded-xl p-4 border border-amber-200/80">
                  {config.finale.extraMessage}
                </p>
              )}

              <div className="pt-2">
                <h1 className="font-pixel text-lg sm:text-2xl text-rose-600 leading-relaxed">
                  {config.finale.promptQuestion}
                </h1>
              </div>
            </div>

            {/* Custom Developer Links & QR Code Images */}
            {(validLinks.length > 0 || validQrs.length > 0) && (
              <div className="space-y-4 pt-1">
                {validLinks.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {validLinks.map((lnk, idx) => (
                      <a
                        key={idx}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => sound.playClick()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                      >
                        <span>{lnk.label || 'Open Link'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                )}

                {validQrs.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    {validQrs.map((qr, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-white border-2 border-amber-300 shadow-sm flex flex-col items-center gap-2 max-w-[180px]"
                      >
                        <img
                          src={qr.imageUrl}
                          alt={qr.caption || 'QR Code'}
                          className="w-32 h-32 object-contain rounded-lg"
                        />
                        {qr.caption && (
                          <span className="text-xs font-medium text-slate-700 text-center">
                            {qr.caption}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => handleAccept(config.finale.yesButton)}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-sm sm:text-base border-b-4 border-emerald-700 active:border-b-0 active:translate-y-1 transition-all cursor-pointer shadow-[0_0_24px_rgba(16,185,129,0.45)]"
              >
                {config.finale.yesButton}
              </button>

              <button
                type="button"
                onClick={() => handleAccept(config.finale.absolutelyYesButton)}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-pixel text-sm sm:text-base border-b-4 border-rose-800 active:border-b-0 active:translate-y-1 transition-all cursor-pointer shadow-[0_0_28px_rgba(244,63,94,0.5)]"
              >
                {config.finale.absolutelyYesButton}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-slate-950/90 border-4 border-amber-400 p-7 sm:p-11 text-center shadow-[0_0_70px_rgba(250,204,21,0.5)] backdrop-blur-md space-y-5">
            <div className="inline-flex items-center justify-center gap-2 text-amber-300">
              <PartyPopper className="w-8 h-8" />
              <PixelHeart className="w-7 h-7" />
              <PartyPopper className="w-8 h-8" />
            </div>

            {selectedChoice && (
              <div className="font-pixel text-[10px] sm:text-xs text-emerald-300">
                YOU PICKED: {selectedChoice}
              </div>
            )}

            <h1 className="font-pixel text-xl sm:text-3xl text-amber-300 leading-relaxed">
              {config.finale.celebrationTitle}
            </h1>

            <p className="text-base sm:text-xl text-rose-200 font-semibold">
              {config.finale.celebrationMessage}
            </p>

            {/* Keep Links & QR Images prominently shown right inside the Celebration Interface! */}
            {validLinks.length > 0 && (
              <div className="rounded-2xl bg-slate-900/90 border border-sky-500/40 p-4 space-y-2.5">
                <div className="font-pixel text-[10px] text-sky-300 tracking-wider">
                  YOUR SPECIAL LINK{validLinks.length > 1 ? 'S' : ''}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {validLinks.map((lnk, idx) => (
                    <a
                      key={idx}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sound.playClick()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                    >
                      <span>{lnk.label || 'Open Link'}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {validQrs.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-4">
                {validQrs.map((qr, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-white border-2 border-amber-300 shadow-sm flex flex-col items-center gap-2 max-w-[180px]"
                  >
                    <img
                      src={qr.imageUrl}
                      alt={qr.caption || 'QR Code'}
                      className="w-32 h-32 object-contain rounded-lg"
                    />
                    {qr.caption && (
                      <span className="text-xs font-medium text-slate-800 text-center">
                        {qr.caption}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1">
              {celebrationSprites.map((m, idx) => (
                <button
                  key={`${m.sprite}-${idx}`}
                  type="button"
                  onClick={(e) => handlePetMascot(m.kind, m.variant, m.quote, e)}
                  aria-label={`Pet ${m.alt}`}
                  className="cursor-pointer hover:scale-110 transition-transform"
                >
                  <CutoutSprite
                    sprite={m.sprite}
                    config={config}
                    alt={m.alt}
                    className={`${m.cls} animate-bounce`}
                  />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onReplayAll();
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Back to Title</span>
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-30 text-center text-xs text-slate-400 pb-1">
        Thank you for playing through every stage
      </footer>

      {bubbles.map((b) => (
        <div
          key={b.id}
          className="fixed pointer-events-none z-50 animate-heart-rise flex flex-col items-center gap-1"
          style={{ left: b.x - 20, top: b.y - 30 }}
        >
          <span className="px-2 py-1 rounded-lg bg-slate-950/90 border border-amber-300 text-[10px] font-pixel text-amber-200 whitespace-nowrap">
            {b.text}
          </span>
          <PixelHeart className="w-5 h-5" />
        </div>
      ))}
    </div>
  );
};
