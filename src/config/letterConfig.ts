/**
 * ============================================================================
 * LETTER_CONFIG — Edit any text, Pokémon clues, Finale words, QR codes, & links
 * ============================================================================
 * Open the Secret Developer Dashboard anytime via:
 * - Keyboard: Ctrl + Shift + D (or Alt + Shift + D)
 * - Touch/Click: Tap "HIGH SCORE 0003120" on Title Screen or "THE LETTER" header 5 times
 */

export interface FinaleLinkItem {
  label: string;
  url: string;
}

export interface FinaleQrItem {
  caption: string;
  imageUrl: string;
}

export interface LetterConfig {
  arcadeHeader: {
    player1Label: string;
    highScoreLabel: string;
    player2Label: string;
    pressStartTitle: string;
    insertCoinPrompt: string;
  };
  game1: {
    id: 1;
    title: string;
    subtitle: string;
    description: string;
    words: string[];
    fullLine: string;
  };
  game2: {
    id: 2;
    title: string;
    subtitle: string;
    description: string;
    bossName: string;
    loreHint: string;
  };
  game3: {
    id: 3;
    title: string;
    subtitle: string;
    description: string;
    loreIntro: string;
    pokemonClues: {
      name: string;
      highlightWord: string;
      description: string;
    }[];
    fullLine: string;
    endHint: string;
  };
  game4: {
    id: 4;
    title: string;
    subtitle: string;
    description: string;
    miceCount: number;
  };
  game5: {
    id: 5;
    title: string;
    subtitle: string;
    description: string;
    gridLines: {
      bottom: string;
      middle: string;
      top: string;
    };
    fullLine: string;
  };
  game6: {
    id: 6;
    title: string;
    subtitle: string;
    description: string;
    totalRooms: number;
  };
  finale: {
    heading: string;
    promptQuestion: string;
    extraMessage: string;
    links: FinaleLinkItem[];
    qrImages: FinaleQrItem[];
    yesButton: string;
    absolutelyYesButton: string;
    celebrationTitle: string;
    celebrationMessage: string;
    catEasterEggNote: string;
  };
  telegram: {
    enabled: boolean;
    chatId: string;
    endpointUrl: string;
  };
  sprites: {
    puspinCat: string;
    puspinCalico: string;
    puspinOrange: string;
    puspinBlackWhite: string;
    cockatielBird: string;
    parrotBlue: string;
    parrotGreen: string;
    nanaMain: string;
    nanaAlt: string;
    marioPlayerUrl: string;
  };
}

export const DEFAULT_LETTER_CONFIG: LetterConfig = {
  arcadeHeader: {
    player1Label: '1P 00',
    highScoreLabel: 'HIGH SCORE 0003120',
    player2Label: '2P',
    pressStartTitle: 'PRESS START',
    insertCoinPrompt: 'INSERT COIN TO CONTINUE',
  },

  game1: {
    id: 1,
    title: 'Space Shooter',
    subtitle: 'Game 1 · 3-Level Vertical Shooter',
    description: 'Fight through 3 escalating space waves and decode the signal in Level 3.',
    words: ['i', 'still', 'like', 'you'],
    fullLine: 'i still like you',
  },

  game2: {
    id: 2,
    title: 'Rowlet Boss',
    subtitle: 'Game 2 · Owl Arena Battle',
    description: 'Dodge feather waves, grab health potions, and defeat Boss Rowlet for 🌼 & 💍.',
    bossName: 'ROWLET',
    loreHint: 'Whoa! Rowlet dropped 🌼 & 💍 and fluttered back toward a Pokémon-style world...',
  },

  game3: {
    id: 3,
    title: 'Pokémon Clues',
    subtitle: 'Game 3 · OG Game Boy World',
    description: 'Explore as Pikachu, weaken wild Pokémon to 0% HP, and catch all 3 fast!',
    loreIntro: 'You tracked Rowlet here! Weaken wild Pokémon to 0% before they heal & catch all 3!',
    pokemonClues: [
      {
        name: 'IVYSAUR',
        highlightWord: 'I',
        description: 'I-conic plant-frog buddy who never leaves a friend behind.',
      },
      {
        name: 'MEWTWO',
        highlightWord: 'MISS',
        description: 'MISS-terious psychic power that makes every quiet moment feel far away.',
      },
      {
        name: 'YVELTAL',
        highlightWord: 'YOU',
        description: 'YOU-nique sky legend with a yearning to be close once more.',
      },
    ],
    fullLine: 'I, MISS, YOU',
    endHint: 'psst, did u see the code',
  },

  game4: {
    id: 4,
    title: 'Peach’s Run',
    subtitle: 'Game 4 · Mario World & Tunnels',
    description: 'Play as Princess Peach across 3 levels & warp tunnels to stomp all 5 mice.',
    miceCount: 5,
  },

  game5: {
    id: 5,
    title: 'Prom Tetris',
    subtitle: 'Game 5 · 3-Level Classic Brick Game',
    description: 'Clear full rows cleanly across 3 levels to reveal the promposal message!',
    gridLines: {
      bottom: 'Can I',
      middle: 'Go To Prom',
      top: 'With You',
    },
    fullLine: 'Can I Go To Prom With You?',
  },

  game6: {
    id: 6,
    title: 'Soul Knight',
    subtitle: 'Game 6 · 6-Room Pixel Dungeon',
    description: 'Battle through 6 pixelated dungeon rooms with sword, blaster, torches & portals!',
    totalRooms: 6,
  },

  finale: {
    heading: 'A Letter For You',
    promptQuestion: 'Can I Go To Prom With You?',
    extraMessage:
      'Every level was built just for you — from space waves to dungeon portals. Take your time reading this, and let me know your answer below!',
    links: [
      {
        label: 'Open Our Playlist / Surprise Link',
        url: 'https://open.spotify.com',
      },
    ],
    qrImages: [],
    yesButton: 'YES!',
    absolutelyYesButton: 'ABSOLUTELY YES!',
    celebrationTitle: 'PROM DATE CONFIRMED!',
    celebrationMessage: 'Best high score ever. See you at prom!!',
    catEasterEggNote:
      'Psst… you petted the Puspins 10 times! They wanted to whisper a secret before you start: every little moment with you—quiet laughs, random talks, all of it—already feels like my favorite memory. Hope this little arcade makes you smile today ♥',
  },

  telegram: {
    enabled: true,
    chatId: '',
    endpointUrl: '/api/telegram',
  },

  sprites: {
    puspinCat: '/src/assets/images/puspin_cutout_1797348196451.jpg',
    puspinCalico: '/src/assets/images/cat_cutout_1797345037179.jpg',
    puspinOrange: '/src/assets/images/cat_tuxedo_1797345037844.jpg',
    puspinBlackWhite: '/src/assets/images/puspin_blackwhite_cutout_1797352197585.jpg',
    cockatielBird: '/src/assets/images/cockatiel_cutout_1797348195210.jpg',
    parrotBlue: '/src/assets/images/bird_cutout_1797345037439.jpg',
    parrotGreen: '/src/assets/images/parrot_green_cutout_1797352197188.jpg',
    nanaMain: '/assets/aistudio/images_fb123acb.jpg',
    nanaAlt: '/assets/aistudio/jose-mtt-img-20241212-wa0028_b17d42b4.jpg',
    marioPlayerUrl: '',
  },
};

export const LETTER_CONFIG: LetterConfig = DEFAULT_LETTER_CONFIG;

const STORAGE_KEY = 'love_letter_arcade_config_v3';

export function loadSavedConfig(): LetterConfig {
  if (typeof window === 'undefined') return DEFAULT_LETTER_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LETTER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LetterConfig>;
    return {
      ...DEFAULT_LETTER_CONFIG,
      ...parsed,
      arcadeHeader: { ...DEFAULT_LETTER_CONFIG.arcadeHeader, ...(parsed.arcadeHeader || {}) },
      game1: { ...DEFAULT_LETTER_CONFIG.game1, ...(parsed.game1 || {}) },
      game2: { ...DEFAULT_LETTER_CONFIG.game2, ...(parsed.game2 || {}) },
      game3: {
        ...DEFAULT_LETTER_CONFIG.game3,
        ...(parsed.game3 || {}),
        pokemonClues: parsed.game3?.pokemonClues || DEFAULT_LETTER_CONFIG.game3.pokemonClues,
      },
      game4: { ...DEFAULT_LETTER_CONFIG.game4, ...(parsed.game4 || {}) },
      game5: {
        ...DEFAULT_LETTER_CONFIG.game5,
        ...(parsed.game5 || {}),
        gridLines: {
          ...DEFAULT_LETTER_CONFIG.game5.gridLines,
          ...(parsed.game5?.gridLines || {}),
        },
      },
      game6: { ...DEFAULT_LETTER_CONFIG.game6, ...(parsed.game6 || {}) },
      finale: {
        ...DEFAULT_LETTER_CONFIG.finale,
        ...(parsed.finale || {}),
        links: Array.isArray(parsed.finale?.links)
          ? parsed.finale.links
          : DEFAULT_LETTER_CONFIG.finale.links,
        qrImages: Array.isArray(parsed.finale?.qrImages)
          ? parsed.finale.qrImages
          : DEFAULT_LETTER_CONFIG.finale.qrImages,
      },
      telegram: {
        ...DEFAULT_LETTER_CONFIG.telegram,
        ...(parsed.telegram || {}),
      },
      sprites: {
        ...DEFAULT_LETTER_CONFIG.sprites,
        ...(parsed.sprites || {}),
        // Ensure newly added pet cutouts always resolve to bundled defaults if missing in older saves
        puspinCalico:
          parsed.sprites?.puspinCalico || DEFAULT_LETTER_CONFIG.sprites.puspinCalico,
        puspinOrange:
          parsed.sprites?.puspinOrange || DEFAULT_LETTER_CONFIG.sprites.puspinOrange,
        puspinBlackWhite:
          parsed.sprites?.puspinBlackWhite || DEFAULT_LETTER_CONFIG.sprites.puspinBlackWhite,
        parrotBlue: parsed.sprites?.parrotBlue || DEFAULT_LETTER_CONFIG.sprites.parrotBlue,
        parrotGreen: parsed.sprites?.parrotGreen || DEFAULT_LETTER_CONFIG.sprites.parrotGreen,
      },
    };
  } catch {
    return DEFAULT_LETTER_CONFIG;
  }
}

export function saveCustomConfig(cfg: LetterConfig) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function resetCustomConfig(): LetterConfig {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return DEFAULT_LETTER_CONFIG;
}

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;
