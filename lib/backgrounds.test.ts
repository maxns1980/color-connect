import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENIC_BACKGROUNDS,
  parseStoredBackgroundPreference,
  pickRandomScenicTheme,
  resolveGameBackground,
  resolveMenuBackground,
  getNextScenicBackgroundId,
  findBackgroundThemeByUrl,
  getBackgroundFrameStyle,
  getTitleLogoPalette,
  isBackgroundUnlocked,
  getUnlockedScenicBackgrounds,
  parseStoredUnlockedBackgrounds,
  evaluateBackgroundUnlocks,
} from './backgrounds';

test('catalog defines 12 unique scenic backgrounds (6 classic + 6 widescreen)', () => {
  assert.equal(SCENIC_BACKGROUNDS.length, 12);
  const ids = new Set(SCENIC_BACKGROUNDS.map((b) => b.id));
  const urls = new Set(SCENIC_BACKGROUNDS.map((b) => b.url));
  assert.equal(ids.size, 12);
  assert.equal(urls.size, 12);

  const classicIds = [
    'cosmic-observatory',
    'botanical-glasshouse',
    'aurora-fjord',
    'desert-dusk',
    'ocean-grotto',
    'mosaic-sanctuary',
  ];
  for (const id of classicIds) {
    assert.ok(ids.has(id as typeof SCENIC_BACKGROUNDS[number]['id']));
  }

  const expectedNewUrls: Record<string, string> = {
    cyberpunk: '/images/backgrounds/cyberpunk.jpg',
    cosmos: '/images/backgrounds/cosmos.jpg',
    forest: '/images/backgrounds/forest.jpg',
    ocean: '/images/backgrounds/ocean.jpg',
    egypt: '/images/backgrounds/egypt.jpg',
    winter: '/images/backgrounds/winter.jpg',
  };
  for (const [id, url] of Object.entries(expectedNewUrls)) {
    const bg = SCENIC_BACKGROUNDS.find((b) => b.id === id);
    assert.ok(bg, `missing theme ${id}`);
    assert.equal(bg.url, url);
  }

  for (const bg of SCENIC_BACKGROUNDS) {
    assert.ok(bg.url.startsWith('/images/backgrounds/'));
    assert.ok(bg.labelEn.length > 0 && bg.labelPl.length > 0);
    assert.ok(bg.descEn.length > 0 && bg.descPl.length > 0);
  }
});

test('parseStoredBackgroundPreference validates known ids and falls back to random', () => {
  assert.equal(parseStoredBackgroundPreference(null), 'random');
  assert.equal(parseStoredBackgroundPreference(''), 'random');
  assert.equal(parseStoredBackgroundPreference('random'), 'random');
  assert.equal(parseStoredBackgroundPreference('unknown-theme'), 'random');
  assert.equal(parseStoredBackgroundPreference('aurora-fjord'), 'aurora-fjord');
  assert.equal(parseStoredBackgroundPreference('mosaic-sanctuary'), 'mosaic-sanctuary');
});

test('pickRandomScenicTheme handles edge random values and respects locks', () => {
  const classicLast = SCENIC_BACKGROUNDS[5]; // mosaic-sanctuary
  assert.equal(pickRandomScenicTheme(() => 0).id, SCENIC_BACKGROUNDS[0].id);
  assert.equal(pickRandomScenicTheme(() => 1).id, classicLast.id);
  assert.equal(pickRandomScenicTheme(() => -0.5).id, SCENIC_BACKGROUNDS[0].id);

  // With all 6 new themes unlocked, the last item is winter
  const allNew = ['cyberpunk', 'cosmos', 'forest', 'ocean', 'egypt', 'winter'] as const;
  assert.equal(pickRandomScenicTheme(() => 1, allNew).id, 'winter');
});

test('resolveGameBackground preserves special ball style backgrounds', () => {
  const nintendo = resolveGameBackground('aurora-fjord', 'nintendo_png');
  assert.equal(nintendo.url, '/images/backgrounds/nintendo-background.jpg');
  assert.equal(nintendo.theme, null);

  const polityk = resolveGameBackground('desert-dusk', 'polityk_png');
  assert.equal(polityk.url, '/images/backgrounds/polityk-background.jpg');
  assert.equal(polityk.theme, null);

  const flag2 = resolveGameBackground('ocean-grotto', 'flag2_png', () => 0);
  assert.equal(flag2.url, '/images/backgrounds/flag2-background1.jpg');
  assert.equal(flag2.theme, null);
});

test('resolveGameBackground uses pinned or random unlocked theme for standard styles', () => {
  const pinned = resolveGameBackground('desert-dusk', 'default');
  assert.equal(pinned.url, '/images/backgrounds/desert-dusk.jpg');
  assert.equal(pinned.theme?.id, 'desert-dusk');

  // Locked preference falls back to unlocked random pool
  const lockedAttempt = resolveGameBackground('cyberpunk', 'default', () => 0, []);
  assert.equal(lockedAttempt.theme?.id, 'cosmic-observatory');

  // Once unlocked, it can be pinned and randomly picked
  const unlockedPinned = resolveGameBackground('cyberpunk', 'default', () => 0, ['cyberpunk']);
  assert.equal(unlockedPinned.theme?.id, 'cyberpunk');
  assert.equal(unlockedPinned.url, '/images/backgrounds/cyberpunk.jpg');

  const randomized = resolveGameBackground('random', 'gemstone', () => 0.99, ['winter']);
  assert.equal(randomized.theme?.id, 'winter');
  assert.equal(randomized.url, '/images/backgrounds/winter.jpg');
});

test('getNextScenicBackgroundId cycles only through unlocked backgrounds', () => {
  const classicLast = SCENIC_BACKGROUNDS[5]; // mosaic-sanctuary
  assert.equal(getNextScenicBackgroundId(classicLast.url, 'random', []), SCENIC_BACKGROUNDS[0].id);
  assert.equal(
    getNextScenicBackgroundId(SCENIC_BACKGROUNDS[0].url, 'random', []),
    SCENIC_BACKGROUNDS[1].id
  );
  assert.equal(
    getNextScenicBackgroundId(classicLast.url, 'random', ['winter']),
    'winter'
  );
  assert.equal(
    getNextScenicBackgroundId('/images/backgrounds/winter.jpg', 'random', ['winter']),
    SCENIC_BACKGROUNDS[0].id
  );
});

test('background unlock rules match exact requirements and persist safely', () => {
  // 6 classic themes always open, 6 new themes locked by default
  assert.equal(getUnlockedScenicBackgrounds([]).length, 6);
  for (const id of ['cyberpunk', 'cosmos', 'forest', 'ocean', 'egypt', 'winter'] as const) {
    assert.equal(isBackgroundUnlocked(id, []), false);
    assert.equal(isBackgroundUnlocked(id, [id]), true);
  }

  // Just below thresholds -> nothing unlocks
  assert.deepEqual(
    evaluateBackgroundUnlocks(
      { roundScore: 9999, chainLength: 6, comboMultiplier: 3, dailyStreak: 2 },
      []
    ),
    []
  );

  // Exact thresholds unlock individually
  assert.deepEqual(evaluateBackgroundUnlocks({ roundScore: 10000 }, []), ['cosmos']);
  assert.deepEqual(evaluateBackgroundUnlocks({ roundScore: 15000 }, ['cosmos']), ['forest']);
  assert.deepEqual(evaluateBackgroundUnlocks({ chainLength: 7 }, []), ['ocean']);
  assert.deepEqual(evaluateBackgroundUnlocks({ comboMultiplier: 4 }, []), ['egypt']);
  assert.deepEqual(evaluateBackgroundUnlocks({ comboMultiplier: 5 }, ['egypt']), ['cyberpunk']);
  assert.deepEqual(evaluateBackgroundUnlocks({ dailyStreak: 3 }, []), ['winter']);

  // Already unlocked ids are not re-emitted
  assert.deepEqual(evaluateBackgroundUnlocks({ roundScore: 15000 }, ['forest', 'cosmos']), []);

  // Safe localStorage parsing (drops unknown/classic/duplicate values)
  assert.deepEqual(parseStoredUnlockedBackgrounds(null), []);
  assert.deepEqual(parseStoredUnlockedBackgrounds('{bad json'), []);
  assert.deepEqual(
    parseStoredUnlockedBackgrounds(
      JSON.stringify(['forest', 'forest', 'aurora-fjord', 'unknown', 'cyberpunk', 42])
    ),
    ['forest', 'cyberpunk']
  );
});

test('resolveMenuBackground and frame style fallbacks work properly', () => {
  assert.equal(resolveMenuBackground('random', 'ocean-grotto').id, 'ocean-grotto');
  assert.equal(resolveMenuBackground('botanical-glasshouse', 'ocean-grotto').id, 'botanical-glasshouse');
  // Locked menu preference falls back safely to unlocked theme
  assert.equal(resolveMenuBackground('cosmos', 'ocean-grotto', []).id, 'ocean-grotto');
  assert.equal(resolveMenuBackground('cosmos', 'ocean-grotto', ['cosmos']).id, 'cosmos');
  assert.equal(findBackgroundThemeByUrl('/images/backgrounds/missing.jpg'), null);
  const fallbackFrame = getBackgroundFrameStyle(null);
  assert.ok(fallbackFrame.boardTint.startsWith('rgba('));
  assert.ok(fallbackFrame.viewportScrim.startsWith('rgba('));
});

test('getTitleLogoPalette provides tailored palettes for every scenic theme and fallback', () => {
  const fallback = getTitleLogoPalette(null);
  assert.ok(fallback.textTop.startsWith('#'));
  assert.ok(fallback.strokeDark.startsWith('#'));
  assert.ok(fallback.haloColor.startsWith('rgba('));

  const accents = new Set<string>();
  for (const bg of SCENIC_BACKGROUNDS) {
    const p = getTitleLogoPalette(bg);
    assert.ok(p.textTop.startsWith('#') && p.textBottom.startsWith('#'));
    assert.ok(p.accentStart.startsWith('#') && p.accentEnd.startsWith('#'));
    accents.add(`${p.accentStart}-${p.accentMid}-${p.accentEnd}`);
  }
  assert.equal(accents.size, SCENIC_BACKGROUNDS.length);
});

test('background unlock persists through localStorage reload, becomes selectable, and never re-locks', () => {
  const store = new Map<string, string>();
  const storageKey = 'colorConnectUnlockedBackgrounds';
  const prefKey = 'colorConnectBackgroundPreference';

  // Initial state before unlock
  let unlocked = parseStoredUnlockedBackgrounds(store.get(storageKey) ?? null);
  assert.equal(isBackgroundUnlocked('cyberpunk', unlocked), false);
  assert.equal(isBackgroundUnlocked('winter', unlocked), false);
  assert.equal(resolveGameBackground('cyberpunk', 'default', () => 0, unlocked).theme?.id, 'cosmic-observatory');

  // Unlock cyberpunk via combo x5 (and egypt via >= 4)
  const newly = evaluateBackgroundUnlocks({ comboMultiplier: 5 }, unlocked);
  assert.deepEqual(newly.sort(), ['cyberpunk', 'egypt']);
  const nextUnlocked = Array.from(new Set([...unlocked, ...newly]));
  store.set(storageKey, JSON.stringify(nextUnlocked));
  store.set(prefKey, 'cyberpunk');

  // Simulate full page reload from localStorage
  const reloadedUnlocked = parseStoredUnlockedBackgrounds(store.get(storageKey) ?? null);
  const reloadedPref = parseStoredBackgroundPreference(store.get(prefKey) ?? null);
  assert.equal(reloadedPref, 'cyberpunk');
  assert.equal(isBackgroundUnlocked('cyberpunk', reloadedUnlocked), true);
  assert.equal(isBackgroundUnlocked('egypt', reloadedUnlocked), true);
  assert.equal(isBackgroundUnlocked('winter', reloadedUnlocked), false);
  assert.equal(resolveGameBackground(reloadedPref, 'default', () => 0, reloadedUnlocked).theme?.id, 'cyberpunk');
  assert.equal(resolveMenuBackground(reloadedPref, 'ocean-grotto', reloadedUnlocked).id, 'cyberpunk');
  // Never re-emitted after reload
  assert.deepEqual(evaluateBackgroundUnlocks({ comboMultiplier: 5 }, reloadedUnlocked), []);
  // Also stays unlocked on combo x6
  assert.deepEqual(evaluateBackgroundUnlocks({ comboMultiplier: 6 }, reloadedUnlocked), []);
});

