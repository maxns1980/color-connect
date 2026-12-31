import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNLOCKED_BACKGROUNDS_STORAGE_KEY,
  isBackgroundUnlocked,
  parseStoredUnlockedBackgrounds,
} from './backgrounds';
import {
  SKULL_DAILY_STREAK_MET_STORAGE_KEY,
  SKULL_SCORE_MET_STORAGE_KEY,
  UNLOCKED_BALL_STYLES_STORAGE_KEY,
  isBallStyleUnlocked,
  readSkullConditionsFromStorage,
  readUnlockedBallStylesFromStorage,
} from './ballStyleUnlocks';
import { DAILY_STREAK_STORAGE_KEY } from './dailyChallenge';
import {
  BEST_SCORE_STORAGE_KEY,
  HIGHEST_COMBO_STORAGE_KEY,
  LONGEST_CHAIN_STORAGE_KEY,
  readPlayerRecordsFromStorage,
  recordPlayerRecordsInStorage,
  syncRetroactiveUnlocksFromStorage,
} from './playerStats';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

test('recordPlayerRecordsInStorage persists monotonic best score, longest chain, and highest combo', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(readPlayerRecordsFromStorage(storage), {
    bestScore: 0,
    longestChain: 0,
    highestCombo: 0,
  });

  const afterFirst = recordPlayerRecordsInStorage(storage, {
    roundScore: 12500,
    chainLength: 6,
    comboMultiplier: 4,
  });
  assert.deepEqual(afterFirst, { bestScore: 12500, longestChain: 6, highestCombo: 4 });
  assert.equal(storage.getItem(BEST_SCORE_STORAGE_KEY), '12500');
  assert.equal(storage.getItem(LONGEST_CHAIN_STORAGE_KEY), '6');
  assert.equal(storage.getItem(HIGHEST_COMBO_STORAGE_KEY), '4');

  // Lower values must never overwrite previously saved personal bests
  const afterLower = recordPlayerRecordsInStorage(storage, {
    roundScore: 4000,
    chainLength: 3,
    comboMultiplier: 2,
  });
  assert.deepEqual(afterLower, { bestScore: 12500, longestChain: 6, highestCombo: 4 });

  // Higher values update only the improved fields
  const afterHigher = recordPlayerRecordsInStorage(storage, {
    roundScore: 26000,
    chainLength: 5,
    comboMultiplier: 6,
  });
  assert.deepEqual(afterHigher, { bestScore: 26000, longestChain: 6, highestCombo: 6 });
});

test('pre-existing 3-day daily streak retroactively unlocks Winter background on load', () => {
  const storage = createMemoryStorage({
    [DAILY_STREAK_STORAGE_KEY]: JSON.stringify({
      lastCompletedDate: '2026-12-30',
      streak: 3,
    }),
  });

  const result = syncRetroactiveUnlocksFromStorage(storage);

  assert.equal(result.dailyStreak, 3);
  assert.ok(result.newlyUnlockedBackgrounds.includes('winter'));
  assert.equal(isBackgroundUnlocked('winter', result.unlockedBackgrounds), true);
  assert.equal(isBallStyleUnlocked('skull_png', result.unlockedBallStyles), false);
  assert.equal(result.skullConditions.dailyStreak7Met, false);
  assert.equal(result.skullConditions.score25000Met, false);

  // Persisted to localStorage so subsequent reloads see it immediately
  const persistedBgs = parseStoredUnlockedBackgrounds(
    storage.getItem(UNLOCKED_BACKGROUNDS_STORAGE_KEY)
  );
  assert.equal(isBackgroundUnlocked('winter', persistedBgs), true);
});

test('pre-existing 7-day daily streak retroactively unlocks Winter and marks Skull streak condition separately without unlocking Skulls', () => {
  const storage = createMemoryStorage({
    [DAILY_STREAK_STORAGE_KEY]: JSON.stringify({
      lastCompletedDate: '2026-12-30',
      streak: 7,
    }),
  });

  const result = syncRetroactiveUnlocksFromStorage(storage);

  assert.equal(result.dailyStreak, 7);
  assert.ok(result.unlockedBackgrounds.includes('winter'));
  assert.equal(result.skullConditions.dailyStreak7Met, true);
  assert.equal(result.skullConditions.score25000Met, false);
  assert.equal(isBallStyleUnlocked('skull_png', result.unlockedBallStyles), false);

  // Both separate localStorage flags behave properly
  assert.equal(storage.getItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY), 'true');
  assert.equal(storage.getItem(SKULL_SCORE_MET_STORAGE_KEY), null);

  // Running retroactive sync again emits no duplicate unlocks
  const second = syncRetroactiveUnlocksFromStorage(storage);
  assert.deepEqual(second.newlyUnlockedBackgrounds, []);
  assert.deepEqual(second.newlyUnlockedBallStyles, []);
  assert.equal(readSkullConditionsFromStorage(storage).dailyStreak7Met, true);
});

test('pre-existing 7-day streak AND saved 25,000 best score retroactively unlock Wolves and Skulls together on load', () => {
  const storage = createMemoryStorage({
    [DAILY_STREAK_STORAGE_KEY]: JSON.stringify({
      lastCompletedDate: '2026-12-30',
      streak: 7,
    }),
    [BEST_SCORE_STORAGE_KEY]: '25000',
    [LONGEST_CHAIN_STORAGE_KEY]: '8',
    [HIGHEST_COMBO_STORAGE_KEY]: '6',
  });

  const result = syncRetroactiveUnlocksFromStorage(storage);

  // All backgrounds unlocked
  for (const bg of ['cosmos', 'forest', 'ocean', 'egypt', 'cyberpunk', 'winter'] as const) {
    assert.equal(isBackgroundUnlocked(bg, result.unlockedBackgrounds), true, `expected ${bg} unlocked`);
  }
  // All 4 ball styles unlocked including Skulls
  for (const style of ['wolf_png', 'planet_png', 'fruit_png', 'skull_png'] as const) {
    assert.equal(isBallStyleUnlocked(style, result.unlockedBallStyles), true, `expected ${style} unlocked`);
  }
  assert.equal(result.skullConditions.dailyStreak7Met, true);
  assert.equal(result.skullConditions.score25000Met, true);

  // Persisted across reload
  const reloadedStyles = readUnlockedBallStylesFromStorage(storage);
  assert.equal(isBallStyleUnlocked('skull_png', reloadedStyles), true);
  assert.ok(storage.getItem(UNLOCKED_BALL_STYLES_STORAGE_KEY)?.includes('skull_png'));
});

test('saved 25,000 best score alone unlocks Wolves and marks only the Skull score condition', () => {
  const storage = createMemoryStorage({
    [BEST_SCORE_STORAGE_KEY]: '25000',
  });

  const result = syncRetroactiveUnlocksFromStorage(storage);

  assert.equal(isBallStyleUnlocked('wolf_png', result.unlockedBallStyles), true);
  assert.equal(isBallStyleUnlocked('skull_png', result.unlockedBallStyles), false);
  assert.equal(result.skullConditions.dailyStreak7Met, false);
  assert.equal(result.skullConditions.score25000Met, true);
  assert.equal(storage.getItem(SKULL_SCORE_MET_STORAGE_KEY), 'true');
  assert.equal(storage.getItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY), null);
});

test('malformed localStorage records never crash or unlock anything', () => {
  const storage = createMemoryStorage({
    [DAILY_STREAK_STORAGE_KEY]: '{broken',
    [BEST_SCORE_STORAGE_KEY]: 'not-a-number',
    [LONGEST_CHAIN_STORAGE_KEY]: '-5',
    [HIGHEST_COMBO_STORAGE_KEY]: 'NaN',
  });

  const result = syncRetroactiveUnlocksFromStorage(storage);
  assert.equal(result.dailyStreak, 0);
  assert.deepEqual(result.records, { bestScore: 0, longestChain: 0, highestCombo: 0 });
  assert.deepEqual(result.unlockedBackgrounds, []);
  assert.deepEqual(result.unlockedBallStyles, []);
  assert.deepEqual(result.skullConditions, { dailyStreak7Met: false, score25000Met: false });
});
