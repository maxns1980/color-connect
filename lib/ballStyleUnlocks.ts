import { BallStyle } from '../types';

export type UnlockableBallStyleId = 'wolf_png' | 'planet_png' | 'fruit_png' | 'skull_png';

export type BallStyleUnlockCondition =
  | { kind: 'score'; value: number }
  | { kind: 'chain'; value: number }
  | { kind: 'combo'; value: number }
  | { kind: 'daily-streak'; value: number };

export interface BallStyleConditionProgress {
  key: 'daily-streak-7' | 'score-25000';
  met: boolean;
  labelEn: string;
  labelPl: string;
}

export interface BallStyleUnlockProgress {
  roundScore?: number;
  chainLength?: number;
  comboMultiplier?: number;
  dailyStreak?: number;
}

export interface SkullUnlockConditionsState {
  dailyStreak7Met: boolean;
  score25000Met: boolean;
}

export interface UnlockableBallStyleMeta {
  id: UnlockableBallStyleId;
  folder: 'wolf' | 'planet' | 'fruit' | 'skull';
  labelEn: string;
  labelPl: string;
  reqLabelEn: string;
  reqLabelPl: string;
  conditions: readonly BallStyleUnlockCondition[];
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const BALL_STYLE_STORAGE_KEY = 'colorConnectBallStyle';
export const UNLOCKED_BALL_STYLES_STORAGE_KEY = 'colorConnectUnlockedBallStyles';
export const SKULL_DAILY_STREAK_MET_STORAGE_KEY = 'colorConnectSkullDailyStreak7Met';
export const SKULL_SCORE_MET_STORAGE_KEY = 'colorConnectSkullScore25000Met';

export const UNLOCKABLE_BALL_STYLES: readonly UnlockableBallStyleMeta[] = [
  {
    id: 'wolf_png',
    folder: 'wolf',
    labelEn: 'Wolves',
    labelPl: 'Wilczki',
    reqLabelEn: 'Score 20,000 points in one round',
    reqLabelPl: 'Zdobądź 20 000 punktów w jednej rundzie',
    conditions: [{ kind: 'score', value: 20000 }],
  },
  {
    id: 'planet_png',
    folder: 'planet',
    labelEn: 'Planets',
    labelPl: 'Planety',
    reqLabelEn: 'Connect a chain of at least 8 balls',
    reqLabelPl: 'Połącz łańcuch co najmniej 8 kulek',
    conditions: [{ kind: 'chain', value: 8 }],
  },
  {
    id: 'fruit_png',
    folder: 'fruit',
    labelEn: 'Fruits',
    labelPl: 'Owoce',
    reqLabelEn: 'Reach COMBO x6',
    reqLabelPl: 'Osiągnij COMBO x6',
    conditions: [{ kind: 'combo', value: 6 }],
  },
  {
    id: 'skull_png',
    folder: 'skull',
    labelEn: 'Skulls',
    labelPl: 'Czaszki',
    reqLabelEn: '7-day Daily Challenge streak AND 25,000 points in any round (in any order)',
    reqLabelPl: 'Seria 7 dni Wyzwania Dnia ORAZ 25 000 punktów w dowolnej rundzie (kolejność bez znaczenia)',
    conditions: [
      { kind: 'daily-streak', value: 7 },
      { kind: 'score', value: 25000 },
    ],
  },
] as const;

export function isUnlockableBallStyleId(value: string): value is UnlockableBallStyleId {
  return UNLOCKABLE_BALL_STYLES.some((meta) => meta.id === value);
}

export function findUnlockableBallStyleMeta(
  style: BallStyle | string
): UnlockableBallStyleMeta | null {
  return UNLOCKABLE_BALL_STYLES.find((meta) => meta.id === style) ?? null;
}

export function isBallStyleUnlocked(
  style: BallStyle,
  unlockedIds: ReadonlySet<UnlockableBallStyleId> | readonly UnlockableBallStyleId[] = []
): boolean {
  if (!isUnlockableBallStyleId(style)) return true;
  if (Array.isArray(unlockedIds)) return unlockedIds.includes(style);
  return (unlockedIds as ReadonlySet<UnlockableBallStyleId>).has(style);
}

export function parseStoredUnlockedBallStyles(
  raw: string | null | undefined
): UnlockableBallStyleId[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result = new Set<UnlockableBallStyleId>();
    for (const item of parsed) {
      if (typeof item === 'string' && isUnlockableBallStyleId(item)) {
        result.add(item);
      }
    }
    return Array.from(result);
  } catch {
    return [];
  }
}

export function parseBooleanFlag(raw: string | null | undefined): boolean {
  return raw === 'true' || raw === '1';
}

export function readSkullConditionsFromStorage(
  storage: Pick<StorageLike, 'getItem'> | null | undefined
): SkullUnlockConditionsState {
  if (!storage) {
    return { dailyStreak7Met: false, score25000Met: false };
  }
  try {
    return {
      dailyStreak7Met: parseBooleanFlag(storage.getItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY)),
      score25000Met: parseBooleanFlag(storage.getItem(SKULL_SCORE_MET_STORAGE_KEY)),
    };
  } catch {
    return { dailyStreak7Met: false, score25000Met: false };
  }
}

export function writeSkullConditionsToStorage(
  storage: Pick<StorageLike, 'setItem'> | null | undefined,
  conditions: SkullUnlockConditionsState
): void {
  if (!storage) return;
  try {
    if (conditions.dailyStreak7Met) {
      storage.setItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY, 'true');
    }
    if (conditions.score25000Met) {
      storage.setItem(SKULL_SCORE_MET_STORAGE_KEY, 'true');
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function readUnlockedBallStylesFromStorage(
  storage: Pick<StorageLike, 'getItem'> | null | undefined
): UnlockableBallStyleId[] {
  if (!storage) return [];
  try {
    const stored = parseStoredUnlockedBallStyles(storage.getItem(UNLOCKED_BALL_STYLES_STORAGE_KEY));
    const skullConditions = readSkullConditionsFromStorage(storage);
    if (
      skullConditions.dailyStreak7Met &&
      skullConditions.score25000Met &&
      !stored.includes('skull_png')
    ) {
      stored.push('skull_png');
    }
    return stored;
  } catch {
    return [];
  }
}

export function writeUnlockedBallStylesToStorage(
  storage: Pick<StorageLike, 'setItem'> | null | undefined,
  unlockedIds: readonly UnlockableBallStyleId[]
): void {
  if (!storage) return;
  try {
    const unique = Array.from(new Set(unlockedIds));
    storage.setItem(UNLOCKED_BALL_STYLES_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

const VALID_BALL_STYLES: ReadonlySet<BallStyle> = new Set<BallStyle>([
  'default',
  'heart',
  'gemstone',
  'square',
  'custom_png',
  'nintendo_png',
  'polityk_png',
  'flag_png',
  'flag2_png',
  'wolf_png',
  'planet_png',
  'fruit_png',
  'skull_png',
]);

export function parseStoredBallStyle(
  raw: string | null | undefined,
  unlockedIds: ReadonlySet<UnlockableBallStyleId> | readonly UnlockableBallStyleId[] = []
): BallStyle {
  if (!raw || !VALID_BALL_STYLES.has(raw as BallStyle)) return 'default';
  const style = raw as BallStyle;
  return isBallStyleUnlocked(style, unlockedIds) ? style : 'default';
}

export function getSkullConditionChecklist(
  conditions: SkullUnlockConditionsState
): BallStyleConditionProgress[] {
  return [
    {
      key: 'daily-streak-7',
      met: conditions.dailyStreak7Met,
      labelPl: 'Seria 7 dni Wyzwania Dnia',
      labelEn: '7-day Daily Challenge streak',
    },
    {
      key: 'score-25000',
      met: conditions.score25000Met,
      labelPl: '25 000 punktów w dowolnej rundzie',
      labelEn: '25,000 points in any round',
    },
  ];
}

export interface BallStyleUnlockEvaluation {
  newlyUnlocked: UnlockableBallStyleId[];
  nextUnlocked: UnlockableBallStyleId[];
  nextSkullConditions: SkullUnlockConditionsState;
  skullConditionsChanged: boolean;
}

/**
 * Evaluates all 4 ball style unlock requirements including the two independent
 * persistent conditions required for Skulls (`dailyStreak7Met` AND `score25000Met`).
 * One satisfied Skull condition persists and waits until the other is met.
 */
export function evaluateBallStyleUnlocks(
  progress: BallStyleUnlockProgress,
  unlockedIds: ReadonlySet<UnlockableBallStyleId> | readonly UnlockableBallStyleId[] = [],
  skullConditions: SkullUnlockConditionsState = { dailyStreak7Met: false, score25000Met: false }
): BallStyleUnlockEvaluation {
  const existing = new Set<UnlockableBallStyleId>(
    Array.isArray(unlockedIds) ? unlockedIds : Array.from(unlockedIds)
  );
  const newlyUnlocked: UnlockableBallStyleId[] = [];

  let nextStreak7 = skullConditions.dailyStreak7Met;
  let nextScore25k = skullConditions.score25000Met;

  if (!nextStreak7 && (progress.dailyStreak ?? 0) >= 7) {
    nextStreak7 = true;
  }
  if (!nextScore25k && (progress.roundScore ?? 0) >= 25000) {
    nextScore25k = true;
  }

  const nextSkullConditions: SkullUnlockConditionsState = {
    dailyStreak7Met: nextStreak7,
    score25000Met: nextScore25k,
  };
  const skullConditionsChanged =
    nextStreak7 !== skullConditions.dailyStreak7Met ||
    nextScore25k !== skullConditions.score25000Met;

  if (!existing.has('wolf_png') && (progress.roundScore ?? 0) >= 20000) {
    existing.add('wolf_png');
    newlyUnlocked.push('wolf_png');
  }
  if (!existing.has('planet_png') && (progress.chainLength ?? 0) >= 8) {
    existing.add('planet_png');
    newlyUnlocked.push('planet_png');
  }
  if (!existing.has('fruit_png') && (progress.comboMultiplier ?? 0) >= 6) {
    existing.add('fruit_png');
    newlyUnlocked.push('fruit_png');
  }
  if (!existing.has('skull_png') && nextStreak7 && nextScore25k) {
    existing.add('skull_png');
    newlyUnlocked.push('skull_png');
  }

  return {
    newlyUnlocked,
    nextUnlocked: Array.from(existing),
    nextSkullConditions,
    skullConditionsChanged,
  };
}
