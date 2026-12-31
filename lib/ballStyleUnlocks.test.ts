import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_STYLE_STORAGE_KEY,
  SKULL_DAILY_STREAK_MET_STORAGE_KEY,
  SKULL_SCORE_MET_STORAGE_KEY,
  UNLOCKABLE_BALL_STYLES,
  UNLOCKED_BALL_STYLES_STORAGE_KEY,
  evaluateBallStyleUnlocks,
  getSkullConditionChecklist,
  isBallStyleUnlocked,
  parseStoredBallStyle,
  parseStoredUnlockedBallStyles,
  readSkullConditionsFromStorage,
  readUnlockedBallStylesFromStorage,
  writeSkullConditionsToStorage,
  writeUnlockedBallStylesToStorage,
} from './ballStyleUnlocks';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

test('catalog defines 4 unlockable ball styles with bilingual labels and requirements', () => {
  assert.equal(UNLOCKABLE_BALL_STYLES.length, 4);
  const ids = UNLOCKABLE_BALL_STYLES.map((s) => s.id);
  assert.deepEqual(ids, ['wolf_png', 'planet_png', 'fruit_png', 'skull_png']);
  for (const meta of UNLOCKABLE_BALL_STYLES) {
    assert.ok(meta.labelPl.length > 0 && meta.labelEn.length > 0);
    assert.ok(meta.reqLabelPl.length > 0 && meta.reqLabelEn.length > 0);
    assert.ok(meta.conditions.length >= 1);
  }
});

test('classic ball styles remain always unlocked while 4 new styles start locked', () => {
  assert.equal(isBallStyleUnlocked('default', []), true);
  assert.equal(isBallStyleUnlocked('heart', []), true);
  assert.equal(isBallStyleUnlocked('gemstone', []), true);
  assert.equal(isBallStyleUnlocked('nintendo_png', []), true);
  for (const id of ['wolf_png', 'planet_png', 'fruit_png', 'skull_png'] as const) {
    assert.equal(isBallStyleUnlocked(id, []), false);
    assert.equal(isBallStyleUnlocked(id, [id]), true);
  }
});

test('just below thresholds unlocks nothing; exact thresholds unlock each single-condition style', () => {
  const below = evaluateBallStyleUnlocks(
    { roundScore: 19999, chainLength: 7, comboMultiplier: 5, dailyStreak: 6 },
    [],
    { dailyStreak7Met: false, score25000Met: false }
  );
  assert.deepEqual(below.newlyUnlocked, []);
  assert.deepEqual(below.nextUnlocked, []);
  assert.equal(below.skullConditionsChanged, false);

  const wolf = evaluateBallStyleUnlocks({ roundScore: 20000 }, []);
  assert.deepEqual(wolf.newlyUnlocked, ['wolf_png']);
  assert.deepEqual(wolf.nextUnlocked, ['wolf_png']);

  const planet = evaluateBallStyleUnlocks({ chainLength: 8 }, []);
  assert.deepEqual(planet.newlyUnlocked, ['planet_png']);

  const fruit = evaluateBallStyleUnlocks({ comboMultiplier: 6 }, []);
  assert.deepEqual(fruit.newlyUnlocked, ['fruit_png']);

  // Already unlocked styles are not re-emitted
  const repeat = evaluateBallStyleUnlocks({ roundScore: 20000, chainLength: 8, comboMultiplier: 6 }, [
    'wolf_png',
    'planet_png',
    'fruit_png',
  ]);
  assert.deepEqual(repeat.newlyUnlocked, []);
});

test('skull conditions persist independently in localStorage: streak 7 first, reload, then score 25000', () => {
  const storage = createMemoryStorage();

  // Step 1: Reach 7-day Daily Challenge streak (score still 0)
  const step1 = evaluateBallStyleUnlocks(
    { dailyStreak: 7, roundScore: 0 },
    readUnlockedBallStylesFromStorage(storage),
    readSkullConditionsFromStorage(storage)
  );
  assert.deepEqual(step1.newlyUnlocked, []);
  assert.equal(step1.nextSkullConditions.dailyStreak7Met, true);
  assert.equal(step1.nextSkullConditions.score25000Met, false);
  assert.equal(step1.skullConditionsChanged, true);

  writeSkullConditionsToStorage(storage, step1.nextSkullConditions);
  writeUnlockedBallStylesToStorage(storage, step1.nextUnlocked);

  // Verify separate storage keys
  assert.equal(storage.getItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY), 'true');
  assert.equal(storage.getItem(SKULL_SCORE_MET_STORAGE_KEY), null);

  // Step 2: Simulate full page reload with streak reset to 0
  const reloadedConditions = readSkullConditionsFromStorage(storage);
  const reloadedUnlocked = readUnlockedBallStylesFromStorage(storage);
  assert.equal(reloadedConditions.dailyStreak7Met, true);
  assert.equal(reloadedConditions.score25000Met, false);
  assert.equal(isBallStyleUnlocked('skull_png', reloadedUnlocked), false);
  assert.equal(parseStoredBallStyle('skull_png', reloadedUnlocked), 'default');

  const checklistMid = getSkullConditionChecklist(reloadedConditions);
  assert.equal(checklistMid[0].met, true);
  assert.equal(checklistMid[1].met, false);

  // Step 3: Score 25,000 in a single round even when current dailyStreak is 1
  const step2 = evaluateBallStyleUnlocks(
    { dailyStreak: 1, roundScore: 25000 },
    reloadedUnlocked,
    reloadedConditions
  );
  assert.ok(step2.newlyUnlocked.includes('wolf_png'));
  assert.ok(step2.newlyUnlocked.includes('skull_png'));
  assert.equal(step2.nextSkullConditions.dailyStreak7Met, true);
  assert.equal(step2.nextSkullConditions.score25000Met, true);

  writeSkullConditionsToStorage(storage, step2.nextSkullConditions);
  writeUnlockedBallStylesToStorage(storage, step2.nextUnlocked);
  storage.setItem(BALL_STYLE_STORAGE_KEY, 'skull_png');

  // Step 4: Simulate second page reload -> skull stays unlocked & selected
  const finalUnlocked = readUnlockedBallStylesFromStorage(storage);
  const finalStyle = parseStoredBallStyle(storage.getItem(BALL_STYLE_STORAGE_KEY), finalUnlocked);
  assert.equal(isBallStyleUnlocked('skull_png', finalUnlocked), true);
  assert.equal(finalStyle, 'skull_png');
  assert.deepEqual(
    evaluateBallStyleUnlocks(
      { dailyStreak: 7, roundScore: 25000 },
      finalUnlocked,
      readSkullConditionsFromStorage(storage)
    ).newlyUnlocked,
    []
  );
});

test('skull conditions persist independently in localStorage: score 25000 first, reload, then streak 7', () => {
  const storage = createMemoryStorage();

  // Step 1: Score 25,000 first -> unlocks Wolves, stores skull score flag, Skulls still locked
  const step1 = evaluateBallStyleUnlocks(
    { roundScore: 25000, dailyStreak: 0 },
    readUnlockedBallStylesFromStorage(storage),
    readSkullConditionsFromStorage(storage)
  );
  assert.deepEqual(step1.newlyUnlocked, ['wolf_png']);
  assert.equal(step1.nextSkullConditions.dailyStreak7Met, false);
  assert.equal(step1.nextSkullConditions.score25000Met, true);
  writeSkullConditionsToStorage(storage, step1.nextSkullConditions);
  writeUnlockedBallStylesToStorage(storage, step1.nextUnlocked);

  assert.equal(storage.getItem(SKULL_SCORE_MET_STORAGE_KEY), 'true');
  assert.equal(storage.getItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY), null);

  // Step 2: Reload page, score in new round is 0, reach 7-day streak
  const reloadedConditions = readSkullConditionsFromStorage(storage);
  const reloadedUnlocked = readUnlockedBallStylesFromStorage(storage);
  assert.equal(isBallStyleUnlocked('wolf_png', reloadedUnlocked), true);
  assert.equal(isBallStyleUnlocked('skull_png', reloadedUnlocked), false);

  const checklistMid = getSkullConditionChecklist(reloadedConditions);
  assert.equal(checklistMid[0].met, false);
  assert.equal(checklistMid[1].met, true);

  const step2 = evaluateBallStyleUnlocks(
    { roundScore: 0, dailyStreak: 7 },
    reloadedUnlocked,
    reloadedConditions
  );
  assert.deepEqual(step2.newlyUnlocked, ['skull_png']);
  writeSkullConditionsToStorage(storage, step2.nextSkullConditions);
  writeUnlockedBallStylesToStorage(storage, step2.nextUnlocked);

  // Step 3: Reload again -> both stay unlocked permanently
  const finalUnlocked = readUnlockedBallStylesFromStorage(storage);
  assert.equal(isBallStyleUnlocked('skull_png', finalUnlocked), true);
  assert.equal(isBallStyleUnlocked('wolf_png', finalUnlocked), true);
});

test('readUnlockedBallStylesFromStorage recovers skull_png if both separate flags are true even if array key was empty', () => {
  const storage = createMemoryStorage();
  storage.setItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY, 'true');
  storage.setItem(SKULL_SCORE_MET_STORAGE_KEY, 'true');
  storage.setItem(UNLOCKED_BALL_STYLES_STORAGE_KEY, '[]');

  const recovered = readUnlockedBallStylesFromStorage(storage);
  assert.equal(isBallStyleUnlocked('skull_png', recovered), true);
});

test('parseStoredBallStyle rejects locked/unknown styles and parseStoredUnlockedBallStyles ignores malformed JSON', () => {
  assert.equal(parseStoredBallStyle('wolf_png', []), 'default');
  assert.equal(parseStoredBallStyle('wolf_png', ['wolf_png']), 'wolf_png');
  assert.equal(parseStoredBallStyle('planet_png', ['wolf_png']), 'default');
  assert.equal(parseStoredBallStyle('planet_png', ['planet_png']), 'planet_png');
  assert.equal(parseStoredBallStyle('fruit_png', []), 'default');
  assert.equal(parseStoredBallStyle('fruit_png', ['fruit_png']), 'fruit_png');
  assert.equal(parseStoredBallStyle('nonexistent', ['wolf_png']), 'default');
  assert.equal(parseStoredBallStyle(null, []), 'default');

  assert.deepEqual(parseStoredUnlockedBallStyles(null), []);
  assert.deepEqual(parseStoredUnlockedBallStyles('{not-json'), []);
  assert.deepEqual(
    parseStoredUnlockedBallStyles(
      JSON.stringify(['wolf_png', 'wolf_png', 'default', 'invalid', 'fruit_png', 123])
    ),
    ['wolf_png', 'fruit_png']
  );
});
