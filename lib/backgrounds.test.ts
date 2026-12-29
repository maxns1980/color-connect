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
} from './backgrounds';

test('catalog defines exactly 6 unique scenic backgrounds', () => {
  assert.equal(SCENIC_BACKGROUNDS.length, 6);
  const ids = new Set(SCENIC_BACKGROUNDS.map((b) => b.id));
  const urls = new Set(SCENIC_BACKGROUNDS.map((b) => b.url));
  assert.equal(ids.size, 6);
  assert.equal(urls.size, 6);
  for (const bg of SCENIC_BACKGROUNDS) {
    assert.ok(bg.url.startsWith('/images/backgrounds/'));
    assert.ok(bg.labelEn.length > 0 && bg.labelPl.length > 0);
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

test('pickRandomScenicTheme handles edge random values safely', () => {
  assert.equal(pickRandomScenicTheme(() => 0).id, SCENIC_BACKGROUNDS[0].id);
  assert.equal(pickRandomScenicTheme(() => 1).id, SCENIC_BACKGROUNDS[SCENIC_BACKGROUNDS.length - 1].id);
  assert.equal(pickRandomScenicTheme(() => -0.5).id, SCENIC_BACKGROUNDS[0].id);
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

test('resolveGameBackground uses pinned or random scenic theme for standard styles', () => {
  const pinned = resolveGameBackground('desert-dusk', 'default');
  assert.equal(pinned.url, '/images/backgrounds/desert-dusk.jpg');
  assert.equal(pinned.theme?.id, 'desert-dusk');

  const randomized = resolveGameBackground('random', 'gemstone', () => 0.99);
  assert.equal(randomized.theme?.id, 'mosaic-sanctuary');
  assert.equal(randomized.url, '/images/backgrounds/mosaic-sanctuary.jpg');
});

test('getNextScenicBackgroundId cycles cleanly through all 6 backgrounds', () => {
  const last = SCENIC_BACKGROUNDS[SCENIC_BACKGROUNDS.length - 1];
  assert.equal(getNextScenicBackgroundId(last.url, 'random'), SCENIC_BACKGROUNDS[0].id);
  assert.equal(
    getNextScenicBackgroundId(SCENIC_BACKGROUNDS[0].url, 'random'),
    SCENIC_BACKGROUNDS[1].id
  );
});

test('resolveMenuBackground and frame style fallbacks work properly', () => {
  assert.equal(resolveMenuBackground('random', 'ocean-grotto').id, 'ocean-grotto');
  assert.equal(resolveMenuBackground('botanical-glasshouse', 'ocean-grotto').id, 'botanical-glasshouse');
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
