import { BallStyle } from '../types';

export type ScenicBackgroundId =
  | 'cosmic-observatory'
  | 'botanical-glasshouse'
  | 'aurora-fjord'
  | 'desert-dusk'
  | 'ocean-grotto'
  | 'mosaic-sanctuary'
  | 'cyberpunk'
  | 'cosmos'
  | 'forest'
  | 'ocean'
  | 'egypt'
  | 'winter';

export type BackgroundPreference = 'random' | ScenicBackgroundId;

export type BackgroundUnlockCondition =
  | { kind: 'score'; value: number }
  | { kind: 'chain'; value: number }
  | { kind: 'combo'; value: number }
  | { kind: 'daily-streak'; value: number };

export interface BackgroundUnlockRequirement {
  condition: BackgroundUnlockCondition;
  labelEn: string;
  labelPl: string;
}

export interface BackgroundUnlockProgress {
  roundScore?: number;
  chainLength?: number;
  comboMultiplier?: number;
  dailyStreak?: number;
}

export interface BackgroundTheme {
  id: ScenicBackgroundId;
  url: string;
  labelEn: string;
  labelPl: string;
  descEn: string;
  descPl: string;
  /** Optional achievement requirement; omitted for the 6 classic always-open themes */
  unlockRequirement?: BackgroundUnlockRequirement;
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
export const UNLOCKED_BACKGROUNDS_STORAGE_KEY = 'colorConnectUnlockedBackgrounds';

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
  {
    id: 'cyberpunk',
    url: '/assets/aistudio/tlo-cyberpunk_0a6204ec.jpg',
    labelEn: 'Cyberpunk',
    labelPl: 'Cyberpunk',
    descEn: 'Rain-soaked neon alley lit by magenta and cyan signs.',
    descPl: 'Deszczowa uliczka w blasku różowych i błękitnych neonów.',
    unlockRequirement: {
      condition: { kind: 'combo', value: 5 },
      labelEn: 'Reach Combo x5',
      labelPl: 'Osiągnij Combo x5',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #2a1845 0%, #11162f 56%, #070812 100%)',
    viewportScrim: 'rgba(8, 6, 20, 0.42)',
    boardTint: 'rgba(10, 8, 24, 0.40)',
    frameBorderColor: 'rgba(244, 114, 182, 0.42)',
    frameShadowColor: 'rgba(5, 4, 14, 0.80)',
  },
  {
    id: 'cosmos',
    url: '/assets/aistudio/tlo-kosmos_57034698.jpg',
    labelEn: 'Cosmos',
    labelPl: 'Kosmos',
    descEn: 'Deep galaxy framed by ringed planets and violet nebulae.',
    descPl: 'Głęboka galaktyka z planetami i fioletową mgławicą.',
    unlockRequirement: {
      condition: { kind: 'score', value: 10000 },
      labelEn: 'Score 10,000 points in one round',
      labelPl: 'Zdobądź 10 000 punktów w jednej rundzie',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 40%, #1f1b52 0%, #0b0e29 58%, #040510 100%)',
    viewportScrim: 'rgba(5, 7, 20, 0.34)',
    boardTint: 'rgba(6, 8, 24, 0.28)',
    frameBorderColor: 'rgba(167, 139, 250, 0.42)',
    frameShadowColor: 'rgba(3, 4, 14, 0.82)',
  },
  {
    id: 'forest',
    url: '/assets/aistudio/tlo-las_10cb9cec.jpg',
    labelEn: 'Enchanted Forest',
    labelPl: 'Las',
    descEn: 'Misty night grove with glowing mushrooms and fireflies.',
    descPl: 'Tajemniczy nocny las ze świecącymi grzybami i świetlikami.',
    unlockRequirement: {
      condition: { kind: 'score', value: 5000 },
      labelEn: 'Score 5,000 points in one round',
      labelPl: 'Zdobądź 5 000 punktów w jednej rundzie',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 38%, #1d403c 0%, #0e2222 58%, #071212 100%)',
    viewportScrim: 'rgba(6, 18, 16, 0.40)',
    boardTint: 'rgba(8, 22, 20, 0.36)',
    frameBorderColor: 'rgba(245, 196, 102, 0.38)',
    frameShadowColor: 'rgba(4, 12, 10, 0.78)',
  },
  {
    id: 'ocean',
    url: '/assets/aistudio/tlo-ocean_3dca4ab6.jpg',
    labelEn: 'Ocean',
    labelPl: 'Ocean',
    descEn: 'Sunlit coral reef glowing beneath turquoise ocean rays.',
    descPl: 'Słoneczna rafa koralowa pod turkusowymi promieniami wody.',
    unlockRequirement: {
      condition: { kind: 'chain', value: 7 },
      labelEn: 'Connect a chain of at least 7 balls',
      labelPl: 'Połącz łańcuch co najmniej 7 kulek',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 20%, #0d6e96 0%, #073859 56%, #031a2c 100%)',
    viewportScrim: 'rgba(4, 18, 32, 0.46)',
    boardTint: 'rgba(4, 20, 36, 0.46)',
    frameBorderColor: 'rgba(94, 212, 232, 0.42)',
    frameShadowColor: 'rgba(2, 12, 22, 0.78)',
  },
  {
    id: 'egypt',
    url: '/assets/aistudio/tlo-egipt_96dabd91.jpg',
    labelEn: 'Egypt',
    labelPl: 'Egipt',
    descEn: 'Ancient temple columns overlooking a golden Nile sunset.',
    descPl: 'Starożytne kolumny świątyni i złoty zachód słońca nad Nilem.',
    unlockRequirement: {
      condition: { kind: 'combo', value: 3 },
      labelEn: 'Reach Combo x3',
      labelPl: 'Osiągnij Combo x3',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 42%, #7c4420 0%, #3a1f14 56%, #180d08 100%)',
    viewportScrim: 'rgba(18, 10, 6, 0.42)',
    boardTint: 'rgba(20, 12, 8, 0.42)',
    frameBorderColor: 'rgba(244, 179, 89, 0.44)',
    frameShadowColor: 'rgba(12, 6, 4, 0.80)',
  },
  {
    id: 'winter',
    url: '/assets/aistudio/tlo-zima_80c05b63.jpg',
    labelEn: 'Winter',
    labelPl: 'Zima',
    descEn: 'Snowy alpine village under glowing northern lights.',
    descPl: 'Śnieżna wioska w górach pod nocną zorzą polarną.',
    unlockRequirement: {
      condition: { kind: 'daily-streak', value: 3 },
      labelEn: '3-day Daily Challenge streak',
      labelPl: 'Seria 3 dni w Wyzwaniu Dnia',
    },
    fallbackGradient: 'radial-gradient(circle at 50% 24%, #184266 0%, #0d213d 58%, #061020 100%)',
    viewportScrim: 'rgba(5, 12, 28, 0.40)',
    boardTint: 'rgba(6, 14, 30, 0.38)',
    frameBorderColor: 'rgba(125, 211, 252, 0.40)',
    frameShadowColor: 'rgba(3, 8, 18, 0.80)',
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

export function isBackgroundUnlocked(
  themeOrId: BackgroundTheme | ScenicBackgroundId,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): boolean {
  const theme = typeof themeOrId === 'string' ? findBackgroundThemeById(themeOrId) : themeOrId;
  if (!theme.unlockRequirement) return true;
  if (Array.isArray(unlockedIds)) return unlockedIds.includes(theme.id);
  return (unlockedIds as ReadonlySet<ScenicBackgroundId>).has(theme.id);
}

export function getUnlockedScenicBackgrounds(
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): BackgroundTheme[] {
  return SCENIC_BACKGROUNDS.filter((theme) => isBackgroundUnlocked(theme, unlockedIds));
}

export function parseStoredUnlockedBackgrounds(
  raw: string | null | undefined
): ScenicBackgroundId[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result = new Set<ScenicBackgroundId>();
    for (const item of parsed) {
      if (typeof item === 'string' && isScenicBackgroundId(item)) {
        const theme = findBackgroundThemeById(item);
        if (theme.unlockRequirement) {
          result.add(theme.id);
        }
      }
    }
    return Array.from(result);
  } catch {
    return [];
  }
}

export function evaluateBackgroundUnlocks(
  progress: BackgroundUnlockProgress,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): ScenicBackgroundId[] {
  const newlyUnlocked: ScenicBackgroundId[] = [];
  for (const theme of SCENIC_BACKGROUNDS) {
    const req = theme.unlockRequirement;
    if (!req) continue;
    if (isBackgroundUnlocked(theme, unlockedIds)) continue;

    const { condition } = req;
    let met = false;
    switch (condition.kind) {
      case 'score':
        met = (progress.roundScore ?? 0) >= condition.value;
        break;
      case 'chain':
        met = (progress.chainLength ?? 0) >= condition.value;
        break;
      case 'combo':
        met = (progress.comboMultiplier ?? 0) >= condition.value;
        break;
      case 'daily-streak':
        met = (progress.dailyStreak ?? 0) >= condition.value;
        break;
    }

    if (met) {
      newlyUnlocked.push(theme.id);
    }
  }
  return newlyUnlocked;
}

export function pickRandomScenicTheme(
  randomFn: () => number = Math.random,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): BackgroundTheme {
  const pool = getUnlockedScenicBackgrounds(unlockedIds);
  const available = pool.length > 0 ? pool : [DEFAULT_SCENIC_THEME];
  const safeRandom = Math.min(0.999999, Math.max(0, randomFn()));
  const index = Math.floor(safeRandom * available.length);
  return available[index];
}

export function getNextScenicBackgroundId(
  currentUrl: string | null,
  preference: BackgroundPreference,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): ScenicBackgroundId {
  const pool = getUnlockedScenicBackgrounds(unlockedIds);
  const available = pool.length > 0 ? pool : [DEFAULT_SCENIC_THEME];
  const currentTheme = findBackgroundThemeByUrl(currentUrl);
  if (currentTheme) {
    const idx = available.findIndex((t) => t.id === currentTheme.id);
    if (idx !== -1) {
      return available[(idx + 1) % available.length].id;
    }
  }
  if (preference !== 'random') {
    const idx = available.findIndex((t) => t.id === preference);
    if (idx !== -1) {
      return available[(idx + 1) % available.length].id;
    }
  }
  return available[1 % available.length].id;
}

export function resolveGameBackground(
  preference: BackgroundPreference,
  ballStyle: BallStyle,
  randomFn: () => number = Math.random,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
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

  if (preference === 'random' || !isBackgroundUnlocked(preference, unlockedIds)) {
    const chosen = pickRandomScenicTheme(randomFn, unlockedIds);
    return { url: chosen.url, theme: chosen };
  }

  const theme = findBackgroundThemeById(preference);
  return { url: theme.url, theme };
}

export function resolveMenuBackground(
  preference: BackgroundPreference,
  randomFallbackId: ScenicBackgroundId,
  unlockedIds: ReadonlySet<ScenicBackgroundId> | readonly ScenicBackgroundId[] = []
): BackgroundTheme {
  if (preference !== 'random' && isBackgroundUnlocked(preference, unlockedIds)) {
    return findBackgroundThemeById(preference);
  }
  if (isBackgroundUnlocked(randomFallbackId, unlockedIds)) {
    return findBackgroundThemeById(randomFallbackId);
  }
  return DEFAULT_SCENIC_THEME;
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
  cyberpunk: {
    textTop: '#FFF5FB',
    textBottom: '#F9A8D4',
    subTextFill: '#67E8F9',
    strokeDark: '#0C061B',
    accentStart: '#F472B6',
    accentMid: '#C084FC',
    accentEnd: '#22D3EE',
    haloColor: 'rgba(244, 114, 182, 0.32)',
    rimColor: 'rgba(244, 114, 182, 0.50)',
  },
  cosmos: {
    textTop: '#F8F7FF',
    textBottom: '#C4B5FD',
    subTextFill: '#7DD3FC',
    strokeDark: '#06071A',
    accentStart: '#A78BFA',
    accentMid: '#38BDF8',
    accentEnd: '#E879F9',
    haloColor: 'rgba(139, 92, 246, 0.32)',
    rimColor: 'rgba(167, 139, 250, 0.50)',
  },
  forest: {
    textTop: '#FBFDF5',
    textBottom: '#FDE68A',
    subTextFill: '#A7F3D0',
    strokeDark: '#071714',
    accentStart: '#34D399',
    accentMid: '#FBBF24',
    accentEnd: '#2DD4BF',
    haloColor: 'rgba(251, 191, 36, 0.26)',
    rimColor: 'rgba(110, 231, 183, 0.44)',
  },
  ocean: {
    textTop: '#F0FDFF',
    textBottom: '#7DD3FC',
    subTextFill: '#FDE68A',
    strokeDark: '#031829',
    accentStart: '#06B6D4',
    accentMid: '#F472B6',
    accentEnd: '#38BDF8',
    haloColor: 'rgba(56, 189, 248, 0.30)',
    rimColor: 'rgba(94, 212, 232, 0.50)',
  },
  egypt: {
    textTop: '#FFF9EC',
    textBottom: '#FCD34D',
    subTextFill: '#FDBA74',
    strokeDark: '#1A0B05',
    accentStart: '#F59E0B',
    accentMid: '#FB7185',
    accentEnd: '#2DD4BF',
    haloColor: 'rgba(245, 158, 11, 0.32)',
    rimColor: 'rgba(244, 179, 89, 0.52)',
  },
  winter: {
    textTop: '#F8FBFF',
    textBottom: '#BAE6FD',
    subTextFill: '#A7F3D0',
    strokeDark: '#050F24',
    accentStart: '#7DD3FC',
    accentMid: '#4ADE80',
    accentEnd: '#A78BFA',
    haloColor: 'rgba(74, 222, 128, 0.26)',
    rimColor: 'rgba(125, 211, 252, 0.48)',
  },
};

export function getTitleLogoPalette(theme: BackgroundTheme | null): TitleLogoPalette {
  if (!theme) return DEFAULT_LOGO_PALETTE;
  return LOGO_PALETTES[theme.id] ?? DEFAULT_LOGO_PALETTE;
}
