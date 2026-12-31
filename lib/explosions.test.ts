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
  'wolf_png',
  'planet_png',
  'fruit_png',
  'skull_png',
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
  assert.equal(getExplosionStyleKind('wolf_png'), 'wolf_pack');
  assert.equal(getExplosionStyleKind('planet_png'), 'cosmos_ring');
  assert.equal(getExplosionStyleKind('fruit_png'), 'fruit_splash');
  assert.equal(getExplosionStyleKind('skull_png'), 'skull_smoke');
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

test('new unlockable ball styles emit their dedicated explosion particle variants and physics', () => {
  const runBurst = (ballStyle: BallStyle) =>
    createBurstEffect(
      {
        id: `burst-${ballStyle}`,
        balls: [
          { row: 2, col: 2, color: 'yellow', isChainBall: true },
          { row: 2, col: 3, color: 'yellow', isChainBall: true },
          { row: 2, col: 4, color: 'yellow', isChainBall: true },
        ],
        ballStyle,
        chainLength: 3,
        scoreGain: 90,
        hasColorBomb: false,
        hasUniversalBomb: false,
        centerRow: 2,
        centerCol: 3,
      },
      60,
      48,
      () => 0.5
    );

  const wolf = runBurst('wolf_png');
  const wolfVariants = new Set(wolf.particles.map((p) => p.variant));
  assert.ok(wolf.particles.every((p) => p.kind === 'wolf_pack'));
  assert.ok(wolfVariants.has('fur') && wolfVariants.has('paw') && wolfVariants.has('bone'));

  const planet = runBurst('planet_png');
  const planetVariants = new Set(planet.particles.map((p) => p.variant));
  assert.ok(planet.particles.every((p) => p.kind === 'cosmos_ring'));
  assert.ok(planetVariants.has('star') && planetVariants.has('ring'));

  const fruit = runBurst('fruit_png');
  const fruitVariants = new Set(fruit.particles.map((p) => p.variant));
  assert.ok(fruit.particles.every((p) => p.kind === 'fruit_splash'));
  assert.ok(fruitVariants.has('mini_fruit') && fruitVariants.has('juice') && fruitVariants.has('leaf'));
  assert.ok(
    fruit.particles
      .filter((p) => p.variant === 'mini_fruit')
      .every((p) => p.ballColor === 'yellow' && !p.alignToVelocity),
    'Mini fruit particles should match the exploding ball color and tumble freely'
  );

  const skull = runBurst('skull_png');
  const skullVariants = new Set(skull.particles.map((p) => p.variant));
  assert.ok(skull.particles.every((p) => p.kind === 'skull_smoke'));
  assert.ok(skullVariants.has('mini_skull') && skullVariants.has('bone') && skullVariants.has('smoke'));
  assert.ok(
    skull.particles
      .filter((p) => p.variant === 'mini_skull')
      .every((p) => p.ballColor === 'yellow' && p.gravity > 0 && !p.alignToVelocity),
    'Mini skull particles should match the exploding ball color, fall under gravity, and tumble freely'
  );
  assert.ok(
    skull.particles.filter((p) => p.variant === 'smoke').every((p) => p.gravity < 0),
    'Skull smoke particles should rise upward with negative gravity'
  );
  assert.ok(
    skull.particles.filter((p) => p.variant === 'bone').every((p) => p.gravity > 0),
    'Skull bone particles should fall under positive gravity'
  );
});

