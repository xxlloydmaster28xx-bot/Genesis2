import React, { useEffect, useRef, useState } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { LetterConfig } from '../config/letterConfig';
import { sound } from '../utils/sound';
import { SpriteKey } from '../utils/sprites';
import { CutoutSprite } from './CutoutSprite';
import { PixelEnvelope, PixelHeart, PixelPlanet, PixelRocket } from './PixelArtDecor';

interface HeartBurst {
  id: number;
  x: number;
  y: number;
  bubble?: string;
}

interface StartScreenProps {
  config: LetterConfig;
  currentScore: number;
  highScore: number;
  hasFinishedLetter: boolean;
  onStart: () => void;
  onSecretDevOpen: () => void;
}

interface PetSpot {
  id: string;
  sprite: SpriteKey;
  kind: 'cat' | 'bird' | 'nana';
  variant: number;
  alt: string;
  quote: string;
  positionClass: string;
  sizeClass: string;
  flip?: boolean;
  floatAnim: 'animate-float-slow' | 'animate-float-reverse';
  focusColor: string;
}

const PET_SPOTS: PetSpot[] = [
  // 4 Puspin cat variants
  {
    id: 'cat-tabby',
    sprite: 'puspinCat',
    kind: 'cat',
    variant: 0,
    alt: 'Tabby Puspin cat',
    quote: 'Meow~ ♥',
    positionClass: 'top-[16%] left-[3%] sm:left-[6%]',
    sizeClass: 'w-18 h-18 sm:w-26 sm:h-26 md:w-30 md:h-30',
    floatAnim: 'animate-float-reverse',
    focusColor: 'focus-visible:outline-amber-300',
  },
  {
    id: 'cat-calico',
    sprite: 'puspinCalico',
    kind: 'cat',
    variant: 1,
    alt: 'Calico Puspin cat',
    quote: 'Mrrrow! ♥',
    positionClass: 'top-[13%] right-[4%] sm:right-[8%]',
    sizeClass: 'w-16 h-16 sm:w-22 sm:h-22 md:w-26 md:h-26',
    flip: true,
    floatAnim: 'animate-float-slow',
    focusColor: 'focus-visible:outline-amber-300',
  },
  {
    id: 'cat-orange',
    sprite: 'puspinOrange',
    kind: 'cat',
    variant: 2,
    alt: 'Orange Puspin kitten',
    quote: 'Purr~ ✨',
    positionClass: 'bottom-[9%] left-[25%] sm:left-[28%]',
    sizeClass: 'w-14 h-14 sm:w-20 sm:h-20 md:w-22 md:h-22',
    floatAnim: 'animate-float-reverse',
    focusColor: 'focus-visible:outline-amber-300',
  },
  {
    id: 'cat-bw',
    sprite: 'puspinBlackWhite',
    kind: 'cat',
    variant: 3,
    alt: 'Tuxedo Puspin cat',
    quote: 'Mew! 🐾',
    positionClass: 'hidden sm:block top-[50%] right-[4%] sm:right-[6%]',
    sizeClass: 'w-16 h-16 md:w-22 md:h-22',
    floatAnim: 'animate-float-slow',
    focusColor: 'focus-visible:outline-amber-300',
  },

  // 3 Bird / Parrot variants
  {
    id: 'bird-cockatiel',
    sprite: 'cockatielBird',
    kind: 'bird',
    variant: 0,
    alt: 'Cockatiel bird',
    quote: 'Whee-woo! ♪',
    positionClass: 'top-[13%] right-[25%] sm:right-[30%]',
    sizeClass: 'w-15 h-15 sm:w-22 sm:h-22 md:w-24 md:h-24',
    floatAnim: 'animate-float-slow',
    focusColor: 'focus-visible:outline-sky-300',
  },
  {
    id: 'bird-blue-parrot',
    sprite: 'parrotBlue',
    kind: 'bird',
    variant: 1,
    alt: 'Blue lovebird parrot',
    quote: 'Chirp chirp! ♥',
    positionClass: 'hidden sm:block top-[47%] left-[3%] sm:left-[5%]',
    sizeClass: 'w-16 h-16 md:w-22 md:h-22',
    flip: true,
    floatAnim: 'animate-float-reverse',
    focusColor: 'focus-visible:outline-sky-300',
  },
  {
    id: 'bird-green-parrot',
    sprite: 'parrotGreen',
    kind: 'bird',
    variant: 2,
    alt: 'Green tropical parrot',
    quote: 'Squawk-chirp! ✨',
    positionClass: 'bottom-[9%] right-[24%] sm:right-[27%]',
    sizeClass: 'w-15 h-15 sm:w-20 sm:h-20 md:w-22 md:h-22',
    floatAnim: 'animate-float-slow',
    focusColor: 'focus-visible:outline-emerald-300',
  },

  // 2 Nana MLBB cutouts
  {
    id: 'nana-main',
    sprite: 'nanaMain',
    kind: 'nana',
    variant: 0,
    alt: 'Nana from Mobile Legends',
    quote: 'Hehe! Molina~ ✨',
    positionClass: 'bottom-[10%] left-[3%] sm:left-[7%]',
    sizeClass: 'w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32',
    floatAnim: 'animate-float-slow',
    focusColor: 'focus-visible:outline-pink-300',
  },
  {
    id: 'nana-alt',
    sprite: 'nanaAlt',
    kind: 'nana',
    variant: 1,
    alt: 'Chibi Nana from Mobile Legends',
    quote: 'Nana is ready! 🎀',
    positionClass: 'bottom-[10%] right-[3%] sm:right-[7%]',
    sizeClass: 'w-18 h-18 sm:w-26 sm:h-26 md:w-30 md:h-30',
    floatAnim: 'animate-float-reverse',
    focusColor: 'focus-visible:outline-pink-300',
  },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  config,
  currentScore,
  highScore,
  hasFinishedLetter,
  onStart,
  onSecretDevOpen,
}) => {
  const [hearts, setHearts] = useState<HeartBurst[]>([]);
  const [catPets, setCatPets] = useState(0);
  const [catEasterEggUnlocked, setCatEasterEggUnlocked] = useState(false);
  const [showEasterEggModal, setShowEasterEggModal] = useState(false);
  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showEasterEggModal) {
        if (e.key === 'Escape') setShowEasterEggModal(false);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sound.playInsertCoin();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart, showEasterEggModal]);

  const handleSecretTap = () => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) window.clearTimeout(secretTapTimerRef.current);
    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 1800);
    if (secretTapCountRef.current >= 5) {
      secretTapCountRef.current = 0;
      sound.playVictory();
      onSecretDevOpen();
    }
  };

  const spawnBurst = (
    e: React.MouseEvent | React.FocusEvent,
    bubble?: string,
    playHover = false
  ) => {
    if (playHover) sound.playHeart();
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    if ('clientX' in e && e.clientX) {
      x = e.clientX;
      y = e.clientY;
    } else if (e.currentTarget instanceof HTMLElement) {
      const rect = e.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + 10;
    }
    const id = Date.now() + Math.random();
    setHearts((prev) => [...prev.slice(-16), { id, x, y, bubble }]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1100);
  };

  const spawnHeartShower = () => {
    const count = 12;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const id = Date.now() + Math.random();
        const x = window.innerWidth * (0.12 + Math.random() * 0.76);
        const y = window.innerHeight * (0.35 + Math.random() * 0.45);
        setHearts((prev) => [...prev.slice(-20), { id, x, y }]);
        setTimeout(() => {
          setHearts((prev) => prev.filter((h) => h.id !== id));
        }, 1200);
      }, i * 75);
    }
  };

  const handlePetClick = (pet: PetSpot, e: React.MouseEvent) => {
    if (pet.kind === 'cat') {
      const nextCount = catPets + 1;
      setCatPets(nextCount);

      if (nextCount === 10 && !catEasterEggUnlocked) {
        setCatEasterEggUnlocked(true);
        setShowEasterEggModal(true);
        sound.playPurrEasterEgg();
        spawnBurst(e, 'Secret Love Note! 💌');
        spawnHeartShower();
        return;
      }

      sound.playMeow(pet.variant);
      spawnBurst(e, pet.quote);
    } else if (pet.kind === 'bird') {
      sound.playBirdChirp(pet.variant);
      spawnBurst(e, pet.quote);
    } else {
      sound.playNanaVoice(pet.variant);
      spawnBurst(e, pet.quote);
    }
  };

  const handlePressStart = () => {
    sound.playInsertCoin();
    onStart();
  };

  const formatted1P =
    currentScore > 0
      ? `1P ${String(currentScore).padStart(7, '0')}`
      : config.arcadeHeader.player1Label;
  const formattedHigh = `HIGH SCORE ${String(Math.max(3120, highScore)).padStart(7, '0')}`;

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between overflow-hidden px-4 sm:px-8 py-5">
      {/* Classic Arcade Top HUD with Real Working 1P & High Score */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between font-pixel text-[10px] sm:text-sm tracking-wider pt-1 pr-12 sm:pr-0">
        <div className="text-rose-400 whitespace-nowrap shrink-0">{formatted1P}</div>
        <button
          type="button"
          onClick={handleSecretTap}
          className="text-amber-300 text-center whitespace-nowrap shrink-0 cursor-default select-none bg-transparent border-0 p-0"
          aria-label="High score"
        >
          {formattedHigh}
        </button>
        <div className="text-sky-400 whitespace-nowrap shrink-0">
          {config.arcadeHeader.player2Label}
        </div>
      </header>

      {/* Ambient Space Props: Pixel Rocket & Ringed Planet */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[16%] left-[21%] sm:left-[24%] animate-float-slow opacity-95">
          <PixelPlanet className="w-14 h-14 sm:w-20 sm:h-20" />
        </div>

        <div className="absolute top-[23%] right-[14%] sm:right-[20%] animate-float-reverse rotate-[22deg]">
          <PixelRocket className="w-11 h-11 sm:w-14 sm:h-14" />
        </div>
      </div>

      {/* Interactive Pettable Puspins (4 variants), Cockatiel & Parrots (3 variants), and Nana (2 sprites) */}
      {PET_SPOTS.map((pet) => (
        <button
          key={pet.id}
          type="button"
          onMouseEnter={(e) => spawnBurst(e, undefined, true)}
          onClick={(e) => handlePetClick(pet, e)}
          aria-label={`Pet ${pet.alt}`}
          className={`group absolute ${pet.positionClass} z-20 cursor-pointer ${pet.floatAnim} ${pet.focusColor} rounded-xl active:scale-95 transition-transform`}
        >
          <CutoutSprite
            sprite={pet.sprite}
            config={config}
            alt={pet.alt}
            className={`${pet.sizeClass} ${pet.flip ? '-scale-x-100' : ''} group-hover:scale-110 transition-transform`}
          />
        </button>
      ))}

      {/* Centerpiece: Glowing Yellow-Orange PRESS START & Blinking INSERT COIN */}
      <main className="relative z-30 flex flex-col items-center justify-center text-center my-auto px-4">
        <p className="font-pixel text-[10px] sm:text-xs text-sky-300 tracking-[0.2em] mb-4 uppercase">
          A Playable Love Letter
        </p>

        {hasFinishedLetter && (
          <p className="font-pixel text-[9px] sm:text-[10px] text-emerald-300 tracking-wider mb-4">
            LETTER CLEARED · REPLAY TO BEAT HIGH SCORE
          </p>
        )}

        <button
          type="button"
          onClick={handlePressStart}
          className="group relative cursor-pointer px-6 py-5 sm:px-10 sm:py-7 rounded-2xl border-4 border-amber-400/90 bg-slate-950/75 hover:bg-slate-900/90 active:translate-y-1 transition-all duration-150 shadow-[0_0_40px_rgba(251,146,60,0.35)] hover:shadow-[0_0_55px_rgba(250,204,21,0.6)] focus-visible:outline-4 focus-visible:outline-amber-300"
        >
          <span
            className="block font-pixel text-2xl sm:text-4xl md:text-5xl tracking-wider bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 bg-clip-text text-transparent animate-arcade-glow select-none"
            style={{ WebkitTextStroke: '1px rgba(251, 146, 60, 0.35)' }}
          >
            {config.arcadeHeader.pressStartTitle}
          </span>
        </button>

        <button
          type="button"
          onClick={handlePressStart}
          className="mt-7 font-pixel text-[11px] sm:text-sm text-amber-200 tracking-widest animate-blink-coin cursor-pointer hover:text-white transition-colors"
        >
          {config.arcadeHeader.insertCoinPrompt}
        </button>
      </main>

      <footer className="relative z-20 text-center text-xs text-slate-400 pb-2 space-y-1">
        <div>Tap/pet Puspins, Cockatiel, Parrots &amp; Nana to hear them! · Press Enter to start</div>
        {catPets > 0 && !catEasterEggUnlocked && (
          <div className="text-[11px] text-rose-300/90 font-pixel">
            Puspin Pets: {catPets}/10 🐾
          </div>
        )}
        {catEasterEggUnlocked && (
          <button
            type="button"
            onClick={() => {
              sound.playPurrEasterEgg();
              spawnHeartShower();
              setShowEasterEggModal(true);
            }}
            className="text-[11px] text-rose-300 font-pixel hover:text-amber-300 cursor-pointer underline"
          >
            💌 Read Secret Puspin Love Note Again ♥
          </button>
        )}
      </footer>

      {/* Floating Hearts & Pet Speech Bubbles */}
      {hearts.map((h) => (
        <div
          key={h.id}
          className="fixed pointer-events-none z-50 animate-heart-rise flex flex-col items-center gap-1"
          style={{ left: h.x - 12, top: h.y - 22 }}
        >
          {h.bubble && (
            <span className="px-2 py-1 rounded-lg bg-slate-950/90 border border-amber-300/80 text-[10px] font-pixel text-amber-200 whitespace-nowrap shadow-lg">
              {h.bubble}
            </span>
          )}
          <PixelHeart className="w-6 h-6" />
        </div>
      ))}

      {/* Secret 10-Pet Puspin Love Note Easter Egg Modal */}
      {showEasterEggModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#fff7ed] text-slate-900 border-4 border-rose-400 p-6 sm:p-8 text-center shadow-[0_0_60px_rgba(244,63,94,0.45)] space-y-4">
            <button
              type="button"
              onClick={() => setShowEasterEggModal(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
              aria-label="Close secret love note"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center justify-center gap-2 text-rose-600 font-pixel text-[10px] sm:text-xs">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>SECRET PUSPIN LOVE NOTE</span>
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>

            <div className="flex items-center justify-center gap-2">
              <PixelEnvelope className="w-10 h-8" sealed={false} />
              <PixelHeart className="w-6 h-6" />
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              <CutoutSprite
                sprite="puspinCat"
                config={config}
                alt="Tabby Puspin"
                className="w-14 h-14 sm:w-16 sm:h-16 animate-bounce"
              />
              <CutoutSprite
                sprite="puspinCalico"
                config={config}
                alt="Calico Puspin"
                className="w-14 h-14 sm:w-16 sm:h-16 animate-bounce"
              />
              <CutoutSprite
                sprite="puspinOrange"
                config={config}
                alt="Orange Puspin"
                className="w-14 h-14 sm:w-16 sm:h-16 animate-bounce"
              />
              <CutoutSprite
                sprite="puspinBlackWhite"
                config={config}
                alt="Tuxedo Puspin"
                className="w-14 h-14 sm:w-16 sm:h-16 animate-bounce"
              />
            </div>

            <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 px-5 py-4">
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap font-medium">
                {config.finale.catEasterEggNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.playPurrEasterEgg();
                  spawnHeartShower();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-pixel text-[10px] cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                <span>More Purrs &amp; Hearts</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowEasterEggModal(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-pixel text-[10px] cursor-pointer"
              >
                Aww, Thank You ♥
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
