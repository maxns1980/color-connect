import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatLeaderboardScore,
  getLeaderboardChromePalette,
  getRankOrbSpec,
  getRankTier,
} from './leaderboard';
import { DEFAULT_SCENIC_THEME, SCENIC_BACKGROUNDS } from './backgrounds';

test('getRankTier maps podium ranks 1-3 and standard ranks 4+', () => {
  assert.equal(getRankTier(1), 'gold');
  assert.equal(getRankTier(2), 'silver');
  assert.equal(getRankTier(3), 'bronze');
  assert.equal(getRankTier(4), 'standard');
  assert.equal(getRankTier(10), 'standard');
});

test('formatLeaderboardScore formats Polish with non-breaking spaces and English with commas', () => {
  assert.equal(formatLeaderboardScore(154320, 'pl'), '154\u00A0320');
  assert.equal(formatLeaderboardScore(9945, 'pl'), '9\u00A0945');
  assert.equal(formatLeaderboardScore(420, 'pl'), '420');
  assert.equal(formatLeaderboardScore(154320, 'en'), '154,320');
  assert.equal(formatLeaderboardScore(9945, 'en'), '9,945');
  assert.equal(formatLeaderboardScore(-50, 'en'), '0');
  assert.equal(formatLeaderboardScore(Number.NaN, 'pl'), '0');
});

test('getRankOrbSpec returns glossy orb specs only for top 3 podium ranks', () => {
  const gold = getRankOrbSpec(1, '#090D1F');
  const silver = getRankOrbSpec(2, '#090D1F');
  const bronze = getRankOrbSpec(3, '#090D1F');
  assert.equal(gold?.tier, 'gold');
  assert.equal(silver?.tier, 'silver');
  assert.equal(bronze?.tier, 'bronze');
  assert.equal(gold?.stroke, '#090D1F');
  assert.equal(getRankOrbSpec(4, '#090D1F'), null);
  assert.equal(getRankOrbSpec(10, '#090D1F'), null);
});

test('getLeaderboardChromePalette derives distinct colors from each scenic theme', () => {
  const cosmic = getLeaderboardChromePalette(DEFAULT_SCENIC_THEME);
  const ocean = getLeaderboardChromePalette(
    SCENIC_BACKGROUNDS.find((t) => t.id === 'ocean-grotto') ?? null
  );
  const fallback = getLeaderboardChromePalette(null);

  assert.equal(cosmic.logo.accentMid, '#F4CA73');
  assert.equal(ocean.logo.accentMid, '#67E8F9');
  assert.notEqual(cosmic.logo.accentStart, ocean.logo.accentStart);
  assert.ok(fallback.panelBg.includes('rgba('));
  assert.ok(fallback.dividerGradient.includes('linear-gradient'));
});
