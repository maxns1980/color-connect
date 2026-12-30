import { BallStyle } from '../types';

export type ScenicBackgroundId =
  | 'cosmic-observatory'
  | 'botanical-glasshouse'
  | 'aurora-fjord'
  | 'desert-dusk'
  | 'ocean-grotto'
  | 'mosaic-sanctuary';

export type BackgroundPreference = 'random' | ScenicBackgroundId;

export interface BackgroundTheme {
  id: ScenicBackgroundId;
  url: string;
  labelEn: string;
  labelPl: string;
  descEn: string;
  descPl: string;
  /** CSS gradient fallback if image fails to load */
  fallbackGradient: string;
  /** Overlay color for the full-screen atmospheric scrim */
  viewportScrim: string;
  /** Subtle inner tint over the board image so all 6 ball colors stay crisp */
  boardTint: string;
  /** Subtle border/glow accent on the game board frame */
  frameBorderColor: string;
  frameShadowColor: string;
}

export const BACKGROUND_STORAGE_KEY = 'colorConnectBackgroundPreference';

export const SCENIC_BACKGROUNDS: readonly BackgroundTheme[] = [
  {
    id: 'cosmic-observatory',
    url: '/images/backgrounds/cosmic-observatory.jpg',
    labelEn: 'Cosmic Observatory',
    labelPl: 'Obserwatorium Kosmiczne',
    descEn: 'Indigo nebula with soft antique gold stardust.',
    descPl: 'Głęboki kosmos ze złotym pyłem gwiezdnym.',
    fallbackGradient: 'radial-gradient(circle at 50% 35%, #1d3247 0%, #0d1526 55%, #070b14 100%)',
    viewportScrim: 'rgba(6, 10, 22, 0.38)',
    boardTint: 'rgba(8, 12, 26, 0.32)',
    frameBorderColor: 'rgba(218, 193, 134, 0.35)',
    frameShadowColor: 'rgba(4, 7, 16, 0.72)',
  },
  {
    id: 'botanical-glasshouse',
    url: '/images/backgrounds/botanical-glasshouse.jpg',
    labelEn: 'Botanical Glasshouse',
    labelPl: 'Szklarnia Botaniczna',
    descEn: 'Twilight conservatory with warm lantern glow.',
    descPl: 'Wieczorna oranżeria w blasku lampionów.',
    fallbackGradient: 'radial-gradient(circle at 50% 30%, #2c4a46 0%, #162928 55%, #0c1718 100%)',
    viewportScrim: 'rgba(8, 22, 22, 0.48)',
    boardTint: 'rgba(10, 24, 24, 0.44)',
    frameBorderColor: 'rgba(167, 207, 185, 0.36)',
    frameShadowColor: 'rgba(4, 14, 14, 0.72)',
  },
  {
    id: 'aurora-fjord',
    url: '/images/backgrounds/aurora-fjord.jpg',
    labelEn: 'Aurora Fjord',
    labelPl: 'Fiord z Zorzą',
    descEn: 'Nordic twilight water under gentle aurora ribbons.',
    descPl: 'Skandynawski fiord pod łagodną zorzą polarną.',
    fallbackGradient: 'radial-gradient(circle at 50% 25%, #243b55 0%, #132236 58%, #09121e 100%)',
    viewportScrim: 'rgba(8, 16, 30, 0.44)',
    boardTint: 'rgba(10, 18, 32, 0.42)',
    frameBorderColor: 'rgba(148, 214, 192, 0.34)',
    frameShadowColor: 'rgba(5, 11, 22, 0.72)',
  },
  {
    id: 'desert-dusk',
    url: '/images/backgrounds/desert-dusk.jpg',
    labelEn: 'Desert Twilight',
    labelPl: 'Pustynia o Zmierzchu',
    descEn: 'Sculpted dunes bathed in plum and amber dusk.',
    descPl: 'Wydmy w śliwkowym i bursztynowym zmierzchu.',
    fallbackGradient: 'radial-gradient(circle at 60% 30%, #4d3b4e 0%, #252236 55%, #12111e 100%)',
    viewportScrim: 'rgba(14, 13, 26, 0.38)',
    boardTint: 'rgba(16, 15, 30, 0.36)',
    frameBorderColor: 'rgba(229, 182, 140, 0.36)',
    frameShadowColor: 'rgba(8, 7, 16, 0.72)',
  },
  {
    id: 'ocean-grotto',
    url: '/images/backgrounds/ocean-grotto.jpg',
    labelEn: 'Coral Grotto',
    labelPl: 'Podwodna Grota',
    descEn: 'Deep cerulean cavern with dappled light shafts.',
    descPl: 'Błękitna grota z promieniami światła pod wodą.',
    fallbackGradient: 'radial-gradient(circle at 50% 15%, #1b5c73 0%, #0d3242 58%, #061824 100%)',
    viewportScrim: 'rgba(5, 18, 28, 0.42)',
    boardTint: 'rgba(6, 22, 34, 0.38)',
    frameBorderColor: 'rgba(120, 198, 214, 0.36)',
    frameShadowColor: 'rgba(3, 12, 20, 0.74)',
  },
  {
    id: 'mosaic-sanctuary',
    url: '/images/backgrounds/mosaic-sanctuary.jpg',
    labelEn: 'Mosaic Sanctuary',
    labelPl: 'Mozaikowa Świątynia',
    descEn: 'Carved slate stone with jade tiles and brass trim.',
    descPl: 'Rzeźbiony łupek z jadeitową mozaiką i mosiądzem.',
    fallbackGradient: 'radial-gradient(circle at 50% 25%, #273234 0%, #141a1e 58%, #0b0f12 100%)',
    viewportScrim: 'rgba(8, 12, 15, 0.34)',
    boardTint: 'rgba(10, 14, 18, 0.30)',
    frameBorderColor: 'rgba(204, 174, 108, 0.38)',
    frameShadowColor: 'rgba(4, 6, 8, 0.78)',
  },
] as const;

const FLAG2_BACKGROUNDS = [
  '/images/backgrounds/flag2-background1.jpg',
  '/images/backgrounds/flag2-background2.jpg',
  '/images/backgrounds/flag2-background3.jpg',
  '/images/backgrounds/flag2-background4.jpg',
  '/images/backgrounds/flag2-background5.jpg',
  '/images/backgrounds/flag2-background6.jpg',
] as const;

export const DEFAULT_SCENIC_THEME: BackgroundTheme = SCENIC_BACKGROUNDS[0];

export function isScenicBackgroundId(value: string): value is ScenicBackgroundId {
  return SCENIC_BACKGROUNDS.some((theme) => theme.id === value);
}

export function parseStoredBackgroundPreference(raw: string | null | undefined): BackgroundPreference {
  if (!raw || raw === 'random') return 'random';
  if (isScenicBackgroundId(raw)) return raw;
  return 'random';
}

export function findBackgroundThemeById(id: ScenicBackgroundId): BackgroundTheme {
  return SCENIC_BACKGROUNDS.find((theme) => theme.id === id) ?? DEFAULT_SCENIC_THEME;
}

export function findBackgroundThemeByUrl(url: string | null | undefined): BackgroundTheme | null {
  if (!url) return null;
  return SCENIC_BACKGROUNDS.find((theme) => theme.url === url) ?? null;
}

export function pickRandomScenicTheme(randomFn: () => number = Math.random): BackgroundTheme {
  const safeRandom = Math.min(0.999999, Math.max(0, randomFn()));
  const index = Math.floor(safeRandom * SCENIC_BACKGROUNDS.length);
  return SCENIC_BACKGROUNDS[index];
}

export function getNextScenicBackgroundId(
  currentUrl: string | null,
  preference: BackgroundPreference
): ScenicBackgroundId {
  const currentTheme = findBackgroundThemeByUrl(currentUrl);
  if (currentTheme) {
    const idx = SCENIC_BACKGROUNDS.findIndex((t) => t.id === currentTheme.id);
    return SCENIC_BACKGROUNDS[(idx + 1) % SCENIC_BACKGROUNDS.length].id;
  }
  if (preference !== 'random') {
    const idx = SCENIC_BACKGROUNDS.findIndex((t) => t.id === preference);
    return SCENIC_BACKGROUNDS[(idx + 1) % SCENIC_BACKGROUNDS.length].id;
  }
  return SCENIC_BACKGROUNDS[1].id;
}

export function resolveGameBackground(
  preference: BackgroundPreference,
  ballStyle: BallStyle,
  randomFn: () => number = Math.random
): { url: string; theme: BackgroundTheme | null } {
  if (ballStyle === 'nintendo_png') {
    return { url: '/images/backgrounds/nintendo-background.jpg', theme: null };
  }
  if (ballStyle === 'polityk_png') {
    return { url: '/images/backgrounds/polityk-background.jpg', theme: null };
  }
  if (ballStyle === 'flag2_png') {
    const safeRandom = Math.min(0.999999, Math.max(0, randomFn()));
    const idx = Math.floor(safeRandom * FLAG2_BACKGROUNDS.length);
    return { url: FLAG2_BACKGROUNDS[idx], theme: null };
  }

  if (preference === 'random') {
    const chosen = pickRandomScenicTheme(randomFn);
    return { url: chosen.url, theme: chosen };
  }

  const theme = findBackgroundThemeById(preference);
  return { url: theme.url, theme };
}

export function resolveMenuBackground(
  preference: BackgroundPreference,
  randomFallbackId: ScenicBackgroundId
): BackgroundTheme {
  if (preference === 'random') {
    return findBackgroundThemeById(randomFallbackId);
  }
  return findBackgroundThemeById(preference);
}

export function getBackgroundFrameStyle(theme: BackgroundTheme | null): {
  boardTint: string;
  frameBorderColor: string;
  frameShadowColor: string;
  viewportScrim: string;
  fallbackGradient: string;
} {
  if (!theme) {
    return {
      boardTint: 'rgba(8, 12, 22, 0.28)',
      frameBorderColor: 'rgba(255, 255, 255, 0.22)',
      frameShadowColor: 'rgba(0, 0, 0, 0.65)',
      viewportScrim: 'rgba(6, 10, 20, 0.56)',
      fallbackGradient: DEFAULT_SCENIC_THEME.fallbackGradient,
    };
  }
  return {
    boardTint: theme.boardTint,
    frameBorderColor: theme.frameBorderColor,
    frameShadowColor: theme.frameShadowColor,
    viewportScrim: theme.viewportScrim,
    fallbackGradient: theme.fallbackGradient,
  };
}

export interface TitleLogoPalette {
  /** Top highlight stop for the sculpted main lettering */
  textTop: string;
  /** Bottom shade stop for the sculpted main lettering */
  textBottom: string;
  /** Secondary word ("CONNECT") main fill */
  subTextFill: string;
  /** Dark contour stroke + extruded shadow behind lettering */
  strokeDark: string;
  /** Primary accent used on ornamental divider, connector filament, and glows */
  accentStart: string;
  accentMid: string;
  accentEnd: string;
  /** Soft halo behind the emblem */
  haloColor: string;
  /** Subtle plaque/rim tint for contrast on complex artwork */
  rimColor: string;
}

const DEFAULT_LOGO_PALETTE: TitleLogoPalette = {
  textTop: '#FFFDF7',
  textBottom: '#E9CFA0',
  subTextFill: '#F4DFB4',
  strokeDark: '#0A0E1B',
  accentStart: '#60A5FA',
  accentMid: '#F6D379',
  accentEnd: '#34D399',
  haloColor: 'rgba(218, 193, 134, 0.28)',
  rimColor: 'rgba(218, 193, 134, 0.45)',
};

const LOGO_PALETTES: Record<ScenicBackgroundId, TitleLogoPalette> = {
  'cosmic-observatory': {
    textTop: '#FFFDF6',
    textBottom: '#EBD197',
    subTextFill: '#F4DC9F',
    strokeDark: '#090D1F',
    accentStart: '#8FB8FF',
    accentMid: '#F4CA73',
    accentEnd: '#D9A7F5',
    haloColor: 'rgba(229, 192, 114, 0.30)',
    rimColor: 'rgba(229, 192, 114, 0.48)',
  },
  'botanical-glasshouse': {
    textTop: '#F9FFF9',
    textBottom: '#C7E7D5',
    subTextFill: '#F3DC9E',
    strokeDark: '#091A18',
    accentStart: '#7DD3A8',
    accentMid: '#F2CC79',
    accentEnd: '#5CBFA2',
    haloColor: 'rgba(167, 217, 185, 0.28)',
    rimColor: 'rgba(167, 217, 185, 0.45)',
  },
  'aurora-fjord': {
    textTop: '#F6FCFF',
    textBottom: '#BEE8DE',
    subTextFill: '#D4F0F7',
    strokeDark: '#071426',
    accentStart: '#5EEAD4',
    accentMid: '#93C5FD',
    accentEnd: '#6EE7B7',
    haloColor: 'rgba(110, 231, 183, 0.30)',
    rimColor: 'rgba(148, 214, 192, 0.46)',
  },
  'desert-dusk': {
    textTop: '#FFF8F2',
    textBottom: '#F5C9A8',
    subTextFill: '#F7D2A3',
    strokeDark: '#170E21',
    accentStart: '#FB923C',
    accentMid: '#F7B78A',
    accentEnd: '#E8A4C9',
    haloColor: 'rgba(235, 175, 128, 0.30)',
    rimColor: 'rgba(229, 182, 140, 0.48)',
  },
  'ocean-grotto': {
    textTop: '#F2FCFF',
    textBottom: '#9CE3F0',
    subTextFill: '#D7F6FC',
    strokeDark: '#041A29',
    accentStart: '#38BDF8',
    accentMid: '#67E8F9',
    accentEnd: '#5EEAD4',
    haloColor: 'rgba(103, 232, 249, 0.28)',
    rimColor: 'rgba(120, 198, 214, 0.48)',
  },
  'mosaic-sanctuary': {
    textTop: '#FFFDF4',
    textBottom: '#E3C88B',
    subTextFill: '#C6E2D5',
    strokeDark: '#090F12',
    accentStart: '#63C2A3',
    accentMid: '#E3C172',
    accentEnd: '#63C2A3',
    haloColor: 'rgba(204, 174, 108, 0.28)',
    rimColor: 'rgba(204, 174, 108, 0.50)',
  },
};

export function getTitleLogoPalette(theme: BackgroundTheme | null): TitleLogoPalette {
  if (!theme) return DEFAULT_LOGO_PALETTE;
  return LOGO_PALETTES[theme.id] ?? DEFAULT_LOGO_PALETTE;
}
