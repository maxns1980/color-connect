import test from 'node:test';
import assert from 'node:assert/strict';
import { getSculptedButtonTokens } from './buttons';
import { DEFAULT_SCENIC_THEME, SCENIC_BACKGROUNDS } from './backgrounds';

test('getSculptedButtonTokens provides distinct surface tokens per variant', () => {
  const primary = getSculptedButtonTokens('primary', DEFAULT_SCENIC_THEME);
  const secondary = getSculptedButtonTokens('secondary', DEFAULT_SCENIC_THEME);
  const accent = getSculptedButtonTokens('accent', DEFAULT_SCENIC_THEME);
  const back = getSculptedButtonTokens('back', DEFAULT_SCENIC_THEME);
  const danger = getSculptedButtonTokens('danger', DEFAULT_SCENIC_THEME);

  assert.notEqual(primary.background, secondary.background);
  assert.notEqual(accent.background, secondary.background);
  assert.notEqual(back.background, danger.background);
  assert.ok(primary.boxShadow.includes('inset 0 1px 0'));
});

test('getSculptedButtonTokens adapts secondary and back buttons to scenic theme', () => {
  const cosmic = getSculptedButtonTokens('secondary', DEFAULT_SCENIC_THEME);
  const ocean = getSculptedButtonTokens(
    'secondary',
    SCENIC_BACKGROUNDS.find((b) => b.id === 'ocean-grotto') ?? null
  );

  assert.notEqual(cosmic.borderColor, ocean.borderColor);
  assert.notEqual(cosmic.accentMid, ocean.accentMid);
});

test('getSculptedButtonTokens elevates secondary to accent when active=true', () => {
  const inactive = getSculptedButtonTokens('secondary', DEFAULT_SCENIC_THEME, false);
  const active = getSculptedButtonTokens('secondary', DEFAULT_SCENIC_THEME, true);
  const accent = getSculptedButtonTokens('accent', DEFAULT_SCENIC_THEME, false);

  assert.notEqual(inactive.background, active.background);
  assert.equal(active.background, accent.background);
});
