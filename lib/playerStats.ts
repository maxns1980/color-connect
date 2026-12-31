import {
  ScenicBackgroundId,
  UNLOCKED_BACKGROUNDS_STORAGE_KEY,
  evaluateBackgroundUnlocks,
  parseStoredUnlockedBackgrounds,
} from './backgrounds';
import {
  SkullUnlockConditionsState,
  StorageLike,
  UnlockableBallStyleId,
  evaluateBallStyleUnlocks,
  readSkullConditionsFromStorage,
  readUnlockedBallStylesFromStorage,
  writeSkullConditionsToStorage,
  writeUnlockedBallStylesToStorage,
} from './ballStyleUnlocks';
import { DAILY_STREAK_STORAGE_KEY, parseDailyStreak } from './dailyChallenge';

export const BEST_SCORE_STORAGE_KEY = 'colorConnectBestScore';
export const LONGEST_CHAIN_STORAGE_KEY = 'colorConnectLongestChain';
export const HIGHEST_COMBO_STORAGE_KEY = 'colorConnectHighestCombo';

export interface PlayerRecordsState {
  bestScore: number;
  longestChain: number;
  highestCombo: number;
}

export interface PlayerRecordUpdate {
  roundScore?: number;
  chainLength?: number;
  comboMultiplier?: number;
}

export interface RetroactiveUnlockResult {
  records: PlayerRecordsState;
  dailyStreak: number;
  unlockedBackgrounds: ScenicBackgroundId[];
  unlockedBallStyles: UnlockableBallStyleId[];
  skullConditions: SkullUnlockConditionsState;
  newlyUnlockedBackgrounds: ScenicBackgroundId[];
  newlyUnlockedBallStyles: UnlockableBallStyleId[];
}

function parseNonNegativeInt(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

export function readPlayerRecordsFromStorage(
  storage: Pick<StorageLike, 'getItem'> | null | undefined
): PlayerRecordsState {
  if (!storage) {
    return { bestScore: 0, longestChain: 0, highestCombo: 0 };
  }
  try {
    return {
      bestScore: parseNonNegativeInt(storage.getItem(BEST_SCORE_STORAGE_KEY)),
      longestChain: parseNonNegativeInt(storage.getItem(LONGEST_CHAIN_STORAGE_KEY)),
      highestCombo: parseNonNegativeInt(storage.getItem(HIGHEST_COMBO_STORAGE_KEY)),
    };
  } catch {
    return { bestScore: 0, longestChain: 0, highestCombo: 0 };
  }
}

/**
 * Persists monotonically increasing personal bests (score, chain length, combo multiplier)
 * into localStorage without touching any online leaderboard data.
 */
export function recordPlayerRecordsInStorage(
  storage: StorageLike | null | undefined,
  update: PlayerRecordUpdate
): PlayerRecordsState {
  const current = readPlayerRecordsFromStorage(storage);
  if (!storage) return current;

  const nextBestScore = Math.max(
    current.bestScore,
    Number.isFinite(update.roundScore) ? Math.floor(update.roundScore as number) : 0
  );
  const nextLongestChain = Math.max(
    current.longestChain,
    Number.isFinite(update.chainLength) ? Math.floor(update.chainLength as number) : 0
  );
  const nextHighestCombo = Math.max(
    current.highestCombo,
    Number.isFinite(update.comboMultiplier) ? Math.floor(update.comboMultiplier as number) : 0
  );

  try {
    if (nextBestScore > current.bestScore) {
      storage.setItem(BEST_SCORE_STORAGE_KEY, String(nextBestScore));
    }
    if (nextLongestChain > current.longestChain) {
      storage.setItem(LONGEST_CHAIN_STORAGE_KEY, String(nextLongestChain));
    }
    if (nextHighestCombo > current.highestCombo) {
      storage.setItem(HIGHEST_COMBO_STORAGE_KEY, String(nextHighestCombo));
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }

  return {
    bestScore: nextBestScore,
    longestChain: nextLongestChain,
    highestCombo: nextHighestCombo,
  };
}

/**
 * Evaluates all background and ball-style unlock rules retroactively from localStorage
 * records (daily streak, best score, longest chain, highest combo) and persists any
 * newly earned unlocks and independent Skull flags.
 * Never reads or grants unlocks based on online leaderboard names.
 */
export function syncRetroactiveUnlocksFromStorage(
  storage: StorageLike | null | undefined
): RetroactiveUnlockResult {
  const records = readPlayerRecordsFromStorage(storage);
  if (!storage) {
    return {
      records,
      dailyStreak: 0,
      unlockedBackgrounds: [],
      unlockedBallStyles: [],
      skullConditions: { dailyStreak7Met: false, score25000Met: false },
      newlyUnlockedBackgrounds: [],
      newlyUnlockedBallStyles: [],
    };
  }

  let dailyStreak = 0;
  let existingBackgrounds: ScenicBackgroundId[] = [];
  let existingStyles: UnlockableBallStyleId[] = [];
  let existingSkullConditions: SkullUnlockConditionsState = {
    dailyStreak7Met: false,
    score25000Met: false,
  };

  try {
    dailyStreak = parseDailyStreak(storage.getItem(DAILY_STREAK_STORAGE_KEY)).streak;
    existingBackgrounds = parseStoredUnlockedBackgrounds(
      storage.getItem(UNLOCKED_BACKGROUNDS_STORAGE_KEY)
    );
    existingStyles = readUnlockedBallStylesFromStorage(storage);
    existingSkullConditions = readSkullConditionsFromStorage(storage);
  } catch {
    // Fallback to empty defaults if storage read fails
  }

  const progress = {
    dailyStreak,
    roundScore: records.bestScore,
    chainLength: records.longestChain,
    comboMultiplier: records.highestCombo,
  };

  const newlyUnlockedBackgrounds = evaluateBackgroundUnlocks(progress, existingBackgrounds);
  const nextBackgrounds =
    newlyUnlockedBackgrounds.length > 0
      ? Array.from(new Set([...existingBackgrounds, ...newlyUnlockedBackgrounds]))
      : existingBackgrounds;

  const ballEvaluation = evaluateBallStyleUnlocks(
    progress,
    existingStyles,
    existingSkullConditions
  );

  try {
    if (newlyUnlockedBackgrounds.length > 0) {
      storage.setItem(UNLOCKED_BACKGROUNDS_STORAGE_KEY, JSON.stringify(nextBackgrounds));
    }
    if (ballEvaluation.skullConditionsChanged) {
      writeSkullConditionsToStorage(storage, ballEvaluation.nextSkullConditions);
    }
    if (ballEvaluation.newlyUnlocked.length > 0) {
      writeUnlockedBallStylesToStorage(storage, ballEvaluation.nextUnlocked);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }

  return {
    records,
    dailyStreak,
    unlockedBackgrounds: nextBackgrounds,
    unlockedBallStyles: ballEvaluation.nextUnlocked,
    skullConditions: ballEvaluation.nextSkullConditions,
    newlyUnlockedBackgrounds,
    newlyUnlockedBallStyles: ballEvaluation.newlyUnlocked,
  };
}
