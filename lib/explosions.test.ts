import test from 'node:test';
import assert from 'node:assert/strict';
import { BALL_COLORS } from '../constants';
import { BallStyle } from '../types';
import {
  BALL_EXPLOSION_PALETTES,
  MAX_PARTICLES_PER_BALL,
  createBurstEffect,
  getBoardShakeTier,
  getExplosionDurationMs,
  getExplosionStyleKind,
  getExplosionTier,
  getParticleCountForBall,
} from './explosions';

const ALL_STYLES: BallStyle[] = [
  'default',
  'heart',
  'gemstone',
  'square',
  'custom_png',
  'nintendo_png',
  'polityk_png',
  'flag_png',
  'flag2_png',
];

test('every BallStyle maps to a unique explosion style kind and unknown falls back to bubble', () => {
  const seenKinds = new Set<string>();
  for (const style of ALL_STYLES) {
    const kind = getExplosionStyleKind(style);
    seenKinds.add(kind);
  }
  assert.equal(seenKinds.size, ALL_STYLES.length);
  assert.equal(getExplosionStyleKind('default'), 'bubble');
  assert.equal(getExplosionStyleKind('gemstone'), 'crystal');
  assert.equal(getExplosionStyleKind('unknown_future_style'), 'bubble');
});

test('BALL_EXPLOSION_PALETTES covers all 6 ball colors', () => {
  for (const color of BALL_COLORS) {
    const palette = BALL_EXPLOSION_PALETTES[color];
    assert.ok(palette.main.startsWith('#'));
    assert.ok(palette.core.startsWith('#'));
    assert.ok(palette.ring.startsWith('#'));
  }
});

test('explosion tier, duration, particle cap, and board shake scale with chain length and bombs', () => {
  assert.equal(getExplosionTier(2, false), 'small');
  assert.equal(getExplosionTier(3, false), 'small');
  assert.equal(getExplosionTier(4, false), 'medium');
  assert.equal(getExplosionTier(5, false), 'medium');
  assert.equal(getExplosionTier(6, false), 'large');
  assert.equal(getExplosionTier(9, false), 'large');
  assert.equal(getExplosionTier(3, true), 'bomb');

  for (const tier of ['small', 'medium', 'large', 'bomb'] as const) {
    const duration = getExplosionDurationMs(tier);
    assert.ok(duration >= 400 && duration <= 600, `Expected ${tier} duration in 400-600ms, got ${duration}`);
    assert.ok(getParticleCountForBall(tier, false) <= MAX_PARTICLES_PER_BALL);
    assert.ok(getParticleCountForBall(tier, true) <= MAX_PARTICLES_PER_BALL);
  }

  assert.equal(getBoardShakeTier(3, false), 'none');
  assert.equal(getBoardShakeTier(5, false), 'none');
  assert.equal(getBoardShakeTier(6, false), 'large');
  assert.equal(getBoardShakeTier(3, true), 'bomb');
});

test('createBurstEffect scales shockwaves, flash, and bomb full-board blasts properly', () => {
  const smallBurst = createBurstEffect(
    {
      id: 's1',
      balls: [
        { row: 1, col: 1, color: 'red', isChainBall: true },
        { row: 1, col: 2, color: 'red', isChainBall: true },
      ],
      ballStyle: 'default',
      chainLength: 2,
      scoreGain: 40,
      hasColorBomb: false,
      hasUniversalBomb: false,
      centerRow: 1,
      centerCol: 1.5,
    },
    60,
    48,
    () => 0.5
  );
  assert.equal(smallBurst.shockwaves.length, 0);
  assert.equal(smallBurst.flashes.length, 0);
  assert.ok(smallBurst.particles.length > 0 && smallBurst.particles.length <= 2 * MAX_PARTICLES_PER_BALL);
  assert.ok(smallBurst.particles.every((p) => Number.isFinite(p.vx) && Number.isFinite(p.vy) && Number.isFinite(p.gravity) && Number.isFinite(p.angularVelocity)));

  const mediumBurst = createBurstEffect(
    {
      id: 'm1',
      balls: [0, 1, 2, 3].map((col) => ({ row: 2, col, color: 'blue', isChainBall: true })),
      ballStyle: 'gemstone',
      chainLength: 4,
      scoreGain: 160,
      hasColorBomb: false,
      hasUniversalBomb: false,
      centerRow: 2,
      centerCol: 1.5,
    },
    60,
    48,
    () => 0.5
  );
  assert.equal(mediumBurst.shockwaves.length, 1);
  assert.ok(mediumBurst.flashes.length >= 4, 'Gemstone chain balls should emit crystal glints');
  assert.ok(mediumBurst.particles.every((p) => p.kind === 'crystal'));

  const largeBurst = createBurstEffect(
    {
      id: 'l1',
      balls: [0, 1, 2, 3, 4, 5].map((col) => ({ row: 3, col, color: 'green', isChainBall: true })),
      ballStyle: 'heart',
      chainLength: 6,
      scoreGain: 360,
      hasColorBomb: false,
      hasUniversalBomb: false,
      centerRow: 3,
      centerCol: 2.5,
    },
    60,
    48,
    () => 0.5
  );
  assert.ok(largeBurst.shockwaves.length >= 2);
  assert.ok(largeBurst.flashes.some((f) => f.isFullBoard));
  assert.equal(largeBurst.scorePopup?.tier, 'large');
  assert.equal(largeBurst.scorePopup?.text, '+360!');

  const bombBurst = createBurstEffect(
    {
      id: 'b1',
      balls: [
        { row: 3, col: 2, color: 'yellow', powerUpType: 'universalBomb', isChainBall: true },
        { row: 3, col: 1, color: 'yellow', isChainBall: true },
        { row: 3, col: 0, color: 'yellow', isChainBall: true },
      ],
      ballStyle: 'default',
      chainLength: 3,
      scoreGain: 150,
      hasColorBomb: false,
      hasUniversalBomb: true,
      centerRow: 3,
      centerCol: 2,
    },
    60,
    48,
    () => 0.5
  );
  assert.ok(bombBurst.shockwaves.some((sw) => sw.isFullBoard));
  assert.ok(bombBurst.flashes.some((f) => f.isFullBoard));
  assert.equal(bombBurst.scorePopup?.tier, 'bomb');
});
