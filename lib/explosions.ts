import { BALL_COLORS, BOARD_COLS, BOARD_ROWS } from '../constants';
import { BallColor, BallStyle } from '../types';

export type ExplosionTier = 'small' | 'medium' | 'large' | 'bomb';

export type ExplosionStyleKind =
  | 'bubble'
  | 'crystal'
  | 'heart'
  | 'square'
  | 'pixel'
  | 'arcade_star'
  | 'neon_spark'
  | 'ribbon'
  | 'droplet'
  | 'wolf_pack'
  | 'cosmos_ring'
  | 'fruit_splash'
  | 'skull_smoke';

export interface ExplosionColorPalette {
  core: string;
  main: string;
  light: string;
  dark: string;
  accent: string;
  ring: string;
}

export interface ExplosionBurstBall {
  row: number;
  col: number;
  color: BallColor;
  powerUpType?: 'colorBomb' | 'universalBomb';
  isChainBall: boolean;
}

export interface ExplosionBurstEvent {
  id: string;
  balls: ExplosionBurstBall[];
  ballStyle: BallStyle;
  chainLength: number;
  scoreGain: number;
  hasColorBomb: boolean;
  hasUniversalBomb: boolean;
  centerRow: number;
  centerCol: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  angle: number;
  angularVelocity: number;
  life: number;
  maxLife: number;
  color: string;
  strokeColor?: string;
  highlightColor?: string;
  kind: ExplosionStyleKind | 'ember' | 'spark_dot';
  wobblePhase: number;
  wobbleSpeed: number;
  alignToVelocity?: boolean;
  isBrightCore?: boolean;
  variant?: 'fur' | 'paw' | 'bone' | 'star' | 'ring' | 'juice' | 'leaf' | 'mini_fruit' | 'mini_skull' | 'smoke';
  ballColor?: BallColor;
}

export interface Shockwave {
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  lineWidth: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor?: string;
  isFullBoard?: boolean;
}

export interface FlashEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  isFullBoard: boolean;
}

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  tier: ExplosionTier;
  color: string;
  strokeColor: string;
  glowColor: string;
}

export const MAX_PARTICLES_PER_BALL = 30;
export const EXPLOSION_CANVAS_BLEED_PX = 48;

export const EXPLOSION_DURATION_MS: Record<ExplosionTier, number> = {
  small: 420,
  medium: 500,
  large: 570,
  bomb: 600,
};

export const BALL_EXPLOSION_PALETTES: Record<BallColor, ExplosionColorPalette> = {
  yellow: {
    core: '#FEF9C3',
    main: '#FACC15',
    light: '#FDE047',
    dark: '#CA8A04',
    accent: '#FFFBEB',
    ring: '#FDE047',
  },
  red: {
    core: '#FFE4E6',
    main: '#EF4444',
    light: '#FCA5A5',
    dark: '#991B1B',
    accent: '#F97316',
    ring: '#FB7185',
  },
  blue: {
    core: '#E0F2FE',
    main: '#3B82F6',
    light: '#93C5FD',
    dark: '#1D4ED8',
    accent: '#38BDF8',
    ring: '#60A5FA',
  },
  white: {
    core: '#FFFFFF',
    main: '#F1F5F9',
    light: '#FFFFFF',
    dark: '#94A3B8',
    accent: '#E2E8F0',
    ring: '#F8FAFC',
  },
  black: {
    core: '#E2E8F0',
    main: '#334155',
    light: '#94A3B8',
    dark: '#0F172A',
    accent: '#CBD5E1',
    ring: '#94A3B8',
  },
  green: {
    core: '#DCFCE7',
    main: '#22C55E',
    light: '#86EFAC',
    dark: '#15803D',
    accent: '#4ADE80',
    ring: '#4ADE80',
  },
};

const UNIVERSAL_BOMB_COLORS = ['#FFFBEB', '#FEF08A', '#FACC15', '#FB923C', '#F97316', '#EF4444'];
const COLOR_BOMB_ACCENTS = ['#FDE047', '#FB7185', '#38BDF8', '#4ADE80', '#C084FC', '#FFFFFF'];

/**
 * Maps every ball style to its own distinct particle burst personality.
 * Unknown/future styles safely fall back to 'bubble' (default round particles).
 */
export function getExplosionStyleKind(ballStyle: BallStyle | string): ExplosionStyleKind {
  switch (ballStyle) {
    case 'default':
      return 'bubble';
    case 'gemstone':
      return 'crystal';
    case 'heart':
      return 'heart';
    case 'square':
      return 'square';
    case 'custom_png':
      return 'pixel';
    case 'nintendo_png':
      return 'arcade_star';
    case 'polityk_png':
      return 'neon_spark';
    case 'flag_png':
      return 'ribbon';
    case 'flag2_png':
      return 'droplet';
    case 'wolf_png':
      return 'wolf_pack';
    case 'planet_png':
      return 'cosmos_ring';
    case 'fruit_png':
      return 'fruit_splash';
    case 'skull_png':
      return 'skull_smoke';
    default:
      return 'bubble';
  }
}

export function getExplosionTier(chainLength: number, hasBomb = false): ExplosionTier {
  if (hasBomb) return 'bomb';
  if (chainLength >= 6) return 'large';
  if (chainLength >= 4) return 'medium';
  return 'small';
}

export function getExplosionDurationMs(tier: ExplosionTier): number {
  return EXPLOSION_DURATION_MS[tier];
}

export function getParticleCountForBall(tier: ExplosionTier, isBombCenter = false): number {
  if (isBombCenter) return MAX_PARTICLES_PER_BALL;
  switch (tier) {
    case 'small':
      return 10;
    case 'medium':
      return 16;
    case 'large':
      return 24;
    case 'bomb':
      return 20;
  }
}

export function getBoardShakeTier(
  chainLength: number,
  hasBomb: boolean
): 'none' | 'large' | 'bomb' {
  if (hasBomb) return 'bomb';
  if (chainLength >= 6) return 'large';
  return 'none';
}

interface BurstGeometryResult {
  particles: Particle[];
  shockwaves: Shockwave[];
  flashes: FlashEffect[];
  scorePopup: ScorePopup | null;
}

function randomBetween(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

function pickPaletteColor(palette: ExplosionColorPalette, kind: ExplosionStyleKind, index: number): string {
  if (kind === 'arcade_star') {
    const goldChoices = ['#FEF08A', '#FACC15', palette.main, palette.light, '#F59E0B'];
    return goldChoices[index % goldChoices.length];
  }
  if (kind === 'neon_spark') {
    const neonChoices = [palette.core, palette.light, palette.accent, palette.main, '#FFFFFF'];
    return neonChoices[index % neonChoices.length];
  }
  if (kind === 'wolf_pack') {
    const variant = getThemeVariant(kind, index);
    if (variant === 'bone') return '#F5F0E1';
    if (variant === 'paw') return index % 2 === 0 ? palette.dark : palette.main;
    const furChoices = [palette.main, palette.light, palette.core, palette.dark];
    return furChoices[index % furChoices.length];
  }
  if (kind === 'cosmos_ring') {
    const cosmosChoices = [palette.light, '#FEF08A', '#FFFFFF', palette.accent, palette.main];
    return cosmosChoices[index % cosmosChoices.length];
  }
  if (kind === 'fruit_splash') {
    const variant = getThemeVariant(kind, index);
    if (variant === 'leaf') {
      const leafChoices = ['#4ADE80', '#22C55E', '#84CC16', '#16A34A'];
      return leafChoices[index % leafChoices.length];
    }
    const juiceChoices = [palette.main, palette.light, palette.core, palette.accent];
    return juiceChoices[index % juiceChoices.length];
  }
  if (kind === 'skull_smoke') {
    const variant = getThemeVariant(kind, index);
    if (variant === 'smoke') {
      const smokeChoices = ['#4ADE80', '#22C55E', '#86EFAC', '#15803D'];
      return smokeChoices[index % smokeChoices.length];
    }
    const boneChoices = ['#F8FAFC', '#EDE9D5', '#D6D3C1', '#FFFFFF'];
    return boneChoices[index % boneChoices.length];
  }
  const choices = [palette.main, palette.light, palette.main, palette.core, palette.accent, palette.dark];
  return choices[index % choices.length];
}

function getThemeVariant(kind: ExplosionStyleKind, index: number): Particle['variant'] | undefined {
  switch (kind) {
    case 'wolf_pack':
      return index % 5 === 0 ? 'bone' : index % 5 === 2 ? 'paw' : 'fur';
    case 'cosmos_ring':
      return index % 3 === 0 ? 'ring' : 'star';
    case 'fruit_splash':
      if (index % 5 === 0) return 'leaf';
      if (index % 5 === 2 || index % 5 === 4) return 'mini_fruit';
      return 'juice';
    case 'skull_smoke':
      if (index % 5 === 0 || index % 5 === 3) return 'smoke';
      if (index % 5 === 1 || index % 5 === 4) return 'mini_skull';
      return 'bone';
    default:
      return undefined;
  }
}

function getPhysicsProfile(kind: ExplosionStyleKind, scaleFactor: number) {
  switch (kind) {
    case 'bubble':
      // Soft popping bubbles: slightly buoyant, gentle drag, soft floaty rise then calm fade
      return { speedMin: 48 * scaleFactor, speedMax: 155 * scaleFactor, gravity: -45, drag: 3.0, sizeMin: 4.5, sizeMax: 11.5 };
    case 'crystal':
      // Sharp diamond shards: fast outward burst, crisp gravity, lively tumbling
      return { speedMin: 110 * scaleFactor, speedMax: 295 * scaleFactor, gravity: 460, drag: 1.8, sizeMin: 5, sizeMax: 12 };
    case 'heart':
      // Floating mini hearts: gentle upward pop, feather-light gravity
      return { speedMin: 55 * scaleFactor, speedMax: 165 * scaleFactor, gravity: 115, drag: 2.5, sizeMin: 5.5, sizeMax: 12 };
    case 'square':
      // Crisp geometric tiles: snappy radial pop, medium gravity
      return { speedMin: 85 * scaleFactor, speedMax: 225 * scaleFactor, gravity: 380, drag: 2.1, sizeMin: 5, sizeMax: 10.5 };
    case 'pixel':
      // Retro pixel blocks: crisp crunchy burst, arcade gravity
      return { speedMin: 95 * scaleFactor, speedMax: 255 * scaleFactor, gravity: 440, drag: 1.6, sizeMin: 4, sizeMax: 9 };
    case 'arcade_star':
      // Golden stars & discs: joyful high bounce arc
      return { speedMin: 95 * scaleFactor, speedMax: 260 * scaleFactor, gravity: 290, drag: 2.0, sizeMin: 5, sizeMax: 11.5 };
    case 'neon_spark':
      // High-velocity glowing energy sparks aligned to direction
      return { speedMin: 155 * scaleFactor, speedMax: 360 * scaleFactor, gravity: 140, drag: 2.7, sizeMin: 4, sizeMax: 11 };
    case 'ribbon':
      // Fluttering confetti ribbons: strong air drag + side wobble
      return { speedMin: 75 * scaleFactor, speedMax: 225 * scaleFactor, gravity: 230, drag: 3.2, sizeMin: 6, sizeMax: 12.5 };
    case 'droplet':
      // Liquid/glass droplets: sleek splash arc with stronger gravity
      return { speedMin: 95 * scaleFactor, speedMax: 255 * scaleFactor, gravity: 510, drag: 1.5, sizeMin: 4.5, sizeMax: 10.5 };
    case 'wolf_pack':
      // Fluffy fur tufts, paws & tumbling bones: energetic playful burst
      return { speedMin: 82 * scaleFactor, speedMax: 235 * scaleFactor, gravity: 280, drag: 2.35, sizeMin: 6, sizeMax: 13 };
    case 'cosmos_ring':
      // Zero-gravity floating stars and tilted planetary rings
      return { speedMin: 65 * scaleFactor, speedMax: 215 * scaleFactor, gravity: 25, drag: 2.1, sizeMin: 6, sizeMax: 13.5 };
    case 'fruit_splash':
      // Juicy splash droplets and fluttering fresh leaves
      return { speedMin: 95 * scaleFactor, speedMax: 260 * scaleFactor, gravity: 430, drag: 1.85, sizeMin: 5, sizeMax: 12 };
    case 'skull_smoke':
      // Tumbling bone shards mixed with billowing rising green smoke
      return { speedMin: 58 * scaleFactor, speedMax: 205 * scaleFactor, gravity: 210, drag: 2.5, sizeMin: 6.5, sizeMax: 14 };
  }
}

export function createBurstEffect(
  event: ExplosionBurstEvent,
  effectiveCellSize: number,
  bleedPx: number = EXPLOSION_CANVAS_BLEED_PX,
  rng: () => number = Math.random
): BurstGeometryResult {
  const hasBomb = event.hasColorBomb || event.hasUniversalBomb;
  const tier = getExplosionTier(event.chainLength, hasBomb);
  const styleKind = getExplosionStyleKind(event.ballStyle);
  const baseDurationSec = getExplosionDurationMs(tier) / 1000;
  const cellScale = effectiveCellSize / 60;

  const boardWidth = BOARD_COLS * effectiveCellSize;
  const boardHeight = BOARD_ROWS * effectiveCellSize;
  const boardDiagonal = Math.hypot(boardWidth, boardHeight);

  const toCanvasX = (col: number) => bleedPx + col * effectiveCellSize + effectiveCellSize / 2;
  const toCanvasY = (row: number) => bleedPx + row * effectiveCellSize + effectiveCellSize / 2;

  const tierSpeedScale =
    tier === 'small' ? 0.85 : tier === 'medium' ? 1.1 : tier === 'large' ? 1.32 : 1.48;
  const profile = getPhysicsProfile(styleKind, tierSpeedScale * (0.78 + 0.22 * cellScale));

  const particles: Particle[] = [];
  const shockwaves: Shockwave[] = [];
  const flashes: FlashEffect[] = [];

  const mainColor = event.balls[0]?.color ?? 'yellow';
  const mainPalette = BALL_EXPLOSION_PALETTES[mainColor];
  const centerX = toCanvasX(event.centerCol);
  const centerY = toCanvasY(event.centerRow);

  // Per-ball particles (capped strictly at MAX_PARTICLES_PER_BALL = 30 per ball)
  event.balls.forEach((ball) => {
    const bx = toCanvasX(ball.col);
    const by = toCanvasY(ball.row);
    const isUniversalBomb = ball.powerUpType === 'universalBomb';
    const isColorBomb = ball.powerUpType === 'colorBomb';
    const isBombCenter = isUniversalBomb || isColorBomb;

    const palette = BALL_EXPLOSION_PALETTES[ball.color];
    const particleCount = Math.min(
      MAX_PARTICLES_PER_BALL,
      isBombCenter
        ? MAX_PARTICLES_PER_BALL
        : ball.isChainBall
          ? getParticleCountForBall(tier, false)
          : Math.max(8, Math.round(getParticleCountForBall(tier, false) * 0.65))
    );

    for (let i = 0; i < particleCount; i++) {
      const baseAngle = (Math.PI * 2 * i) / particleCount;
      const angle = baseAngle + randomBetween(rng, -0.35, 0.35);

      if (isUniversalBomb) {
        const speed = randomBetween(rng, 110, 390) * (0.82 + 0.22 * cellScale);
        particles.push({
          x: bx + Math.cos(angle) * randomBetween(rng, 0, effectiveCellSize * 0.14),
          y: by + Math.sin(angle) * randomBetween(rng, 0, effectiveCellSize * 0.14),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randomBetween(rng, 25, 85),
          gravity: i % 3 === 0 ? 180 : 420,
          drag: i % 3 === 0 ? 2.4 : 1.7,
          size: randomBetween(rng, 4.5, 13) * (0.85 + 0.15 * cellScale),
          angle: angle,
          angularVelocity: randomBetween(rng, -9, 9),
          life: 0,
          maxLife: baseDurationSec * randomBetween(rng, 0.68, 1.0),
          color: UNIVERSAL_BOMB_COLORS[i % UNIVERSAL_BOMB_COLORS.length],
          strokeColor: '#7C2D12',
          highlightColor: '#FFFFFF',
          kind: i % 4 === 0 ? 'crystal' : i % 3 === 0 ? 'spark_dot' : 'ember',
          wobblePhase: randomBetween(rng, 0, Math.PI * 2),
          wobbleSpeed: randomBetween(rng, 4, 8),
          alignToVelocity: i % 3 === 0,
          isBrightCore: i % 5 === 0,
        });
        continue;
      }

      if (isColorBomb) {
        const speed = randomBetween(rng, 120, 410) * (0.82 + 0.22 * cellScale);
        const colorChoice = i % 2 === 0 ? COLOR_BOMB_ACCENTS[i % COLOR_BOMB_ACCENTS.length] : palette.light;
        particles.push({
          x: bx + Math.cos(angle) * randomBetween(rng, 0, effectiveCellSize * 0.12),
          y: by + Math.sin(angle) * randomBetween(rng, 0, effectiveCellSize * 0.12),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randomBetween(rng, 20, 75),
          gravity: i % 2 === 0 ? 160 : 280,
          drag: 2.3,
          size: randomBetween(rng, 5, 12.5) * (0.85 + 0.15 * cellScale),
          angle,
          angularVelocity: randomBetween(rng, -11, 11),
          life: 0,
          maxLife: baseDurationSec * randomBetween(rng, 0.72, 1.0),
          color: colorChoice,
          highlightColor: '#FFFFFF',
          kind: i % 3 === 0 ? 'arcade_star' : i % 2 === 0 ? 'neon_spark' : styleKind,
          wobblePhase: randomBetween(rng, 0, Math.PI * 2),
          wobbleSpeed: randomBetween(rng, 6, 12),
          alignToVelocity: i % 2 === 1,
          isBrightCore: i % 4 === 0,
        });
        continue;
      }

      const speed = randomBetween(rng, profile.speedMin, profile.speedMax);
      const lifeJitter = randomBetween(rng, 0.72, 1.0);
      const particleColor = pickPaletteColor(palette, styleKind, i);
      const variant = getThemeVariant(styleKind, i);

      // Add a crisp vertical kick for heart / ribbon / crystal bursts so motion feels juicy
      const upwardBias =
        styleKind === 'bubble'
          ? randomBetween(rng, 10, 45)
          : styleKind === 'skull_smoke' && variant === 'smoke'
            ? randomBetween(rng, 45, 95)
            : styleKind === 'heart' || styleKind === 'ribbon'
              ? randomBetween(rng, 25, 75)
              : randomBetween(rng, 10, 50);

      const particleGravity =
        styleKind === 'skull_smoke'
          ? variant === 'smoke'
            ? -115 * randomBetween(rng, 0.8, 1.2)
            : variant === 'mini_skull'
              ? 360 * randomBetween(rng, 0.85, 1.15)
              : 430 * randomBetween(rng, 0.85, 1.15)
          : styleKind === 'fruit_splash' && variant === 'leaf'
            ? 190 * randomBetween(rng, 0.85, 1.15)
            : styleKind === 'fruit_splash' && variant === 'mini_fruit'
              ? 390 * randomBetween(rng, 0.85, 1.15)
              : profile.gravity * randomBetween(rng, 0.85, 1.15);

      const particleDrag =
        styleKind === 'skull_smoke' && variant === 'smoke'
          ? 3.1
          : styleKind === 'skull_smoke' && variant === 'mini_skull'
            ? 1.75
            : styleKind === 'fruit_splash' && variant === 'leaf'
              ? 3.0
              : styleKind === 'fruit_splash' && variant === 'mini_fruit'
                ? 1.7
                : profile.drag;

      particles.push({
        x: bx + Math.cos(angle) * randomBetween(rng, 0, effectiveCellSize * 0.16),
        y: by + Math.sin(angle) * randomBetween(rng, 0, effectiveCellSize * 0.16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - upwardBias,
        gravity: particleGravity,
        drag: particleDrag,
        size:
          randomBetween(rng, profile.sizeMin, profile.sizeMax) *
          (0.84 + 0.18 * cellScale) *
          (tier === 'small' ? 0.88 : tier === 'large' ? 1.12 : 1) *
          (variant === 'smoke'
            ? 1.32
            : variant === 'ring'
              ? 1.15
              : variant === 'mini_skull'
                ? 1.22
                : variant === 'mini_fruit'
                  ? 1.18
                  : 1),
        angle: styleKind === 'neon_spark' ? angle : randomBetween(rng, 0, Math.PI * 2),
        angularVelocity:
          styleKind === 'bubble' || variant === 'smoke'
            ? randomBetween(rng, -2, 2)
            : styleKind === 'crystal' || styleKind === 'pixel' || variant === 'bone'
              ? randomBetween(rng, -13, 13)
              : variant === 'mini_fruit' || variant === 'mini_skull'
                ? randomBetween(rng, -7, 7)
                : randomBetween(rng, -9, 9),
        life: 0,
        maxLife: baseDurationSec * lifeJitter,
        color: particleColor,
        strokeColor:
          styleKind === 'pixel'
            ? '#09090B'
            : variant === 'bone'
              ? '#475569'
              : variant === 'leaf'
                ? '#14532D'
                : variant === 'smoke'
                  ? '#14532D'
                  : ball.color === 'black'
                    ? '#CBD5E1'
                    : styleKind === 'crystal'
                      ? '#FFFFFF'
                      : palette.dark,
        highlightColor:
          variant === 'smoke'
            ? '#BBF7D0'
            : variant === 'ring'
              ? '#FFFFFF'
              : palette.core,
        kind: styleKind,
        wobblePhase: randomBetween(rng, 0, Math.PI * 2),
        wobbleSpeed: randomBetween(rng, 10, 18),
        alignToVelocity:
          styleKind === 'neon_spark' ||
          styleKind === 'droplet' ||
          (styleKind === 'fruit_splash' && variant === 'juice'),
        isBrightCore: (styleKind === 'crystal' || styleKind === 'cosmos_ring') && i % 4 === 0,
        variant,
        ballColor: variant === 'mini_fruit' || variant === 'mini_skull' ? ball.color : undefined,
      });
    }

    // Individual sparkle flash for gemstone style (sharp diamond glint)
    if (styleKind === 'crystal' && !isBombCenter && ball.isChainBall) {
      flashes.push({
        x: bx,
        y: by,
        radius: effectiveCellSize * (tier === 'small' ? 0.55 : 0.78),
        life: 0,
        maxLife: 0.24,
        color: palette.core,
        alpha: tier === 'small' ? 0.42 : 0.65,
        isFullBoard: false,
      });
    }

    // Bomb centers get huge full-board shockwaves & bright flash cores
    if (isUniversalBomb) {
      shockwaves.push({
        x: bx,
        y: by,
        startRadius: effectiveCellSize * 0.25,
        endRadius: boardDiagonal * 0.78,
        lineWidth: 9 * cellScale,
        life: 0,
        maxLife: 0.56,
        color: '#FDE047',
        secondaryColor: '#F97316',
        isFullBoard: true,
      });
      shockwaves.push({
        x: bx,
        y: by,
        startRadius: effectiveCellSize * 0.12,
        endRadius: effectiveCellSize * 2.9,
        lineWidth: 6 * cellScale,
        life: 0,
        maxLife: 0.38,
        color: '#FFFFFF',
        secondaryColor: '#EF4444',
        isFullBoard: false,
      });
      flashes.push({
        x: bx,
        y: by,
        radius: boardDiagonal * 0.65,
        life: 0,
        maxLife: 0.34,
        color: '#FEF08A',
        alpha: 0.62,
        isFullBoard: true,
      });
    } else if (isColorBomb) {
      shockwaves.push({
        x: bx,
        y: by,
        startRadius: effectiveCellSize * 0.22,
        endRadius: boardDiagonal * 0.85,
        lineWidth: 8.5 * cellScale,
        life: 0,
        maxLife: 0.58,
        color: palette.light,
        secondaryColor: '#FDE047',
        isFullBoard: true,
      });
      shockwaves.push({
        x: bx,
        y: by,
        startRadius: effectiveCellSize * 0.15,
        endRadius: boardDiagonal * 0.48,
        lineWidth: 5 * cellScale,
        life: 0,
        maxLife: 0.4,
        color: '#FFFFFF',
        secondaryColor: palette.accent,
        isFullBoard: false,
      });
      flashes.push({
        x: bx,
        y: by,
        radius: boardDiagonal * 0.7,
        life: 0,
        maxLife: 0.32,
        color: palette.core,
        alpha: 0.54,
        isFullBoard: true,
      });
    }
  });

  // Tier-level shockwaves & flash for non-bomb chains
  if (tier === 'medium') {
    shockwaves.push({
      x: centerX,
      y: centerY,
      startRadius: effectiveCellSize * 0.25,
      endRadius: effectiveCellSize * 2.25,
      lineWidth: 5 * cellScale,
      life: 0,
      maxLife: 0.44,
      color: mainPalette.ring,
      secondaryColor: mainPalette.core,
      isFullBoard: false,
    });
  } else if (tier === 'large') {
    shockwaves.push({
      x: centerX,
      y: centerY,
      startRadius: effectiveCellSize * 0.3,
      endRadius: effectiveCellSize * 3.85,
      lineWidth: 7.5 * cellScale,
      life: 0,
      maxLife: 0.52,
      color: mainPalette.ring,
      secondaryColor: '#FFFFFF',
      isFullBoard: false,
    });
    shockwaves.push({
      x: centerX,
      y: centerY,
      startRadius: effectiveCellSize * 0.15,
      endRadius: effectiveCellSize * 2.3,
      lineWidth: 4 * cellScale,
      life: 0,
      maxLife: 0.36,
      color: '#FFFFFF',
      isFullBoard: false,
    });
    flashes.push({
      x: centerX,
      y: centerY,
      radius: boardDiagonal * 0.55,
      life: 0,
      maxLife: 0.28,
      color: mainPalette.core,
      alpha: 0.46,
      isFullBoard: true,
    });
  }

  // Animated score popup — modest for small/medium, big & dramatic for large/bomb!
  let scorePopup: ScorePopup | null = null;
  if (event.scoreGain > 0) {
    const popupColor =
      tier === 'bomb'
        ? '#FEF08A'
        : tier === 'large'
          ? '#FDE047'
          : mainPalette.core;
    const strokeColor =
      tier === 'bomb'
        ? '#7C2D12'
        : tier === 'large'
          ? '#78350F'
          : '#0F172A';
    scorePopup = {
      x: Math.max(bleedPx + 42, Math.min(bleedPx + boardWidth - 42, centerX)),
      y: Math.max(bleedPx + 36, Math.min(bleedPx + boardHeight - 28, centerY)),
      text: tier === 'large' || tier === 'bomb' ? `+${event.scoreGain}!` : `+${event.scoreGain}`,
      life: 0,
      maxLife: tier === 'bomb' ? 0.68 : tier === 'large' ? 0.64 : tier === 'medium' ? 0.52 : 0.44,
      tier,
      color: popupColor,
      strokeColor,
      glowColor: tier === 'bomb' ? '#F97316' : mainPalette.ring,
    };
  }

  return { particles, shockwaves, flashes, scorePopup };
}

export interface ComboShatterEvent {
  id: string;
  multiplier: number;
  ballStyle: BallStyle;
  colors: string[];
  glowColor: string;
}

/**
 * Generates a burst of particles along the diagonal "-18deg" band of the COMBO banner
 * so expiring combos visibly shatter into the active ball style's v3.2 particles.
 */
export function createComboShatterEffect(
  event: ComboShatterEvent,
  effectiveCellSize: number,
  bleedPx: number = EXPLOSION_CANVAS_BLEED_PX,
  rng: () => number = Math.random
): { particles: Particle[]; shockwaves: Shockwave[] } {
  const boardWidth = BOARD_COLS * effectiveCellSize;
  const boardHeight = BOARD_ROWS * effectiveCellSize;
  const centerX = bleedPx + boardWidth / 2;
  const centerY = bleedPx + boardHeight / 2;
  const cellScale = effectiveCellSize / 60;
  const styleKind = getExplosionStyleKind(event.ballStyle);
  const profile = getPhysicsProfile(styleKind, 1.05 * (0.82 + 0.18 * cellScale));

  const angleRad = (-18 * Math.PI) / 180;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const spanHalf = boardWidth * 0.4;
  const thicknessHalf = effectiveCellSize * 0.45;
  const particleCount = Math.min(48, 28 + Math.max(0, event.multiplier - 2) * 6);
  const palette = event.colors.length > 0 ? event.colors : ['#FEF08A', '#FACC15', '#FFFFFF'];

  const particles: Particle[] = [];
  for (let i = 0; i < particleCount; i++) {
    const along = randomBetween(rng, -spanHalf, spanHalf);
    const across = randomBetween(rng, -thicknessHalf, thicknessHalf);
    const x = centerX + along * cosA - across * sinA;
    const y = centerY + along * sinA + across * cosA;
    const outAngle = Math.atan2(y - centerY, x - centerX) + randomBetween(rng, -0.55, 0.55);
    const speed = randomBetween(rng, profile.speedMin * 0.75, profile.speedMax * 0.95);
    const color = palette[i % palette.length];

    const variant = getThemeVariant(styleKind, i);
    const shatterColor =
      styleKind === 'skull_smoke' && variant === 'smoke'
        ? (i % 4 === 0 ? '#86EFAC' : '#22C55E')
        : styleKind === 'skull_smoke' && variant === 'bone'
          ? '#F5F0E1'
          : styleKind === 'fruit_splash' && variant === 'leaf'
            ? '#4ADE80'
            : color;

    particles.push({
      x,
      y,
      vx: Math.cos(outAngle) * speed,
      vy: Math.sin(outAngle) * speed - randomBetween(rng, 25, 70),
      gravity: styleKind === 'skull_smoke' && variant === 'smoke' ? -110 : profile.gravity * 0.85,
      drag: profile.drag,
      size:
        randomBetween(rng, 4.5, 10.5) *
        (0.86 + 0.16 * cellScale) *
        (variant === 'smoke'
          ? 1.28
          : variant === 'mini_skull'
            ? 1.22
            : variant === 'mini_fruit'
              ? 1.18
              : 1),
      angle: styleKind === 'neon_spark' ? outAngle : randomBetween(rng, 0, Math.PI * 2),
      angularVelocity:
        styleKind === 'bubble' || variant === 'smoke'
          ? randomBetween(rng, -2.5, 2.5)
          : randomBetween(rng, -11, 11),
      life: 0,
      maxLife: randomBetween(rng, 0.44, 0.59),
      color: shatterColor,
      strokeColor:
        styleKind === 'pixel'
          ? '#09090B'
          : variant === 'bone'
            ? '#475569'
            : variant === 'leaf'
              ? '#14532D'
              : '#FFFFFF',
      highlightColor: '#FFFFFF',
      kind: styleKind,
      wobblePhase: randomBetween(rng, 0, Math.PI * 2),
      wobbleSpeed: randomBetween(rng, 10, 18),
      alignToVelocity:
        styleKind === 'neon_spark' ||
        styleKind === 'droplet' ||
        (styleKind === 'fruit_splash' && variant === 'juice'),
      isBrightCore: (styleKind === 'crystal' || styleKind === 'cosmos_ring') && i % 4 === 0,
      variant,
      ballColor:
        variant === 'mini_fruit' || variant === 'mini_skull'
          ? BALL_COLORS[i % BALL_COLORS.length]
          : undefined,
    });
  }

  const shockwaves: Shockwave[] = [
    {
      x: centerX,
      y: centerY,
      startRadius: effectiveCellSize * 0.4,
      endRadius: boardWidth * 0.62,
      lineWidth: 4.5 * cellScale,
      life: 0,
      maxLife: 0.42,
      color: event.glowColor,
      secondaryColor: '#FFFFFF',
      isFullBoard: false,
    },
  ];

  return { particles, shockwaves };
}

