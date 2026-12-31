import { BALL_COLORS, BOARD_COLS, BOARD_ROWS, MIN_MATCH_LENGTH } from '../constants';
import { BallColor, BallStyle, BoardState, Position, SelectedBallEntity } from '../types';
import { isAdjacentCell } from './boardRefill';

export const VR_CELL_SIZE = 0.165;
export const VR_BOARD_WIDTH = BOARD_COLS * VR_CELL_SIZE;
export const VR_BOARD_HEIGHT = BOARD_ROWS * VR_CELL_SIZE;
export const VR_BOARD_POSITION = { x: 0, y: 1.45, z: -2.15 } as const;

export const VR_BALL_HEX_COLORS: Record<BallColor, { base: string; emissive: string; rim: string }> = {
  yellow: { base: '#FACC15', emissive: '#713F12', rim: '#FEF08A' },
  red: { base: '#EF4444', emissive: '#7F1D1D', rim: '#FCA5A5' },
  blue: { base: '#3B82F6', emissive: '#1E3A8A', rim: '#93C5FD' },
  white: { base: '#F1F5F9', emissive: '#475569', rim: '#FFFFFF' },
  black: { base: '#1F2937', emissive: '#0B1120', rim: '#94A3B8' },
  green: { base: '#22C55E', emissive: '#14532D', rim: '#86EFAC' },
};

export interface VrNavigatorLike {
  xr?: {
    isSessionSupported?: (mode: string) => Promise<boolean>;
    requestSession?: (mode: string, options?: XRSessionInit) => Promise<XRSession>;
  };
}

/**
 * Safely checks whether WebXR `immersive-vr` is supported in the current browser.
 * Never throws in desktop/mobile browsers, iframes with disabled XR, or HTTP contexts.
 */
export async function checkImmersiveVrSupport(
  nav: VrNavigatorLike | undefined = typeof navigator !== 'undefined' ? (navigator as VrNavigatorLike) : undefined
): Promise<boolean> {
  try {
    if (!nav?.xr || typeof nav.xr.isSessionSupported !== 'function') {
      return false;
    }
    return Boolean(await nav.xr.isSessionSupported('immersive-vr'));
  } catch {
    return false;
  }
}

/**
 * Requests an `immersive-vr` session (call directly inside a user gesture handler
 * so Quest 3 / Chrome WebXR preserves user activation).
 */
export async function requestImmersiveVrSession(
  nav: VrNavigatorLike | undefined = typeof navigator !== 'undefined' ? (navigator as VrNavigatorLike) : undefined
): Promise<XRSession | null> {
  if (!nav?.xr || typeof nav.xr.requestSession !== 'function') {
    return null;
  }
  return nav.xr.requestSession('immersive-vr', {
    optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
  });
}

/**
 * Converts a board cell (row 0 = top, col 0 = left) into local coordinates
 * centered on the 3D board plane (meters).
 */
export function getBoardCellLocalPosition(
  row: number,
  col: number,
  cellSize: number = VR_CELL_SIZE
): { x: number; y: number } {
  const halfWidth = (BOARD_COLS * cellSize) / 2;
  const halfHeight = (BOARD_ROWS * cellSize) / 2;
  return {
    x: -halfWidth + col * cellSize + cellSize / 2,
    y: halfHeight - row * cellSize - cellSize / 2,
  };
}

/**
 * Maps a laser intersection point in board-local coordinates back to a valid
 * board cell `{ row, col }`, or `null` when outside the playable grid.
 */
export function mapLocalPointToBoardCell(
  localX: number,
  localY: number,
  cellSize: number = VR_CELL_SIZE
): Position | null {
  const halfWidth = (BOARD_COLS * cellSize) / 2;
  const halfHeight = (BOARD_ROWS * cellSize) / 2;

  if (localX < -halfWidth || localX >= halfWidth || localY > halfHeight || localY <= -halfHeight) {
    return null;
  }

  const col = Math.floor((localX + halfWidth) / cellSize);
  const row = Math.floor((halfHeight - localY) / cellSize);

  if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) {
    return null;
  }
  return { row, col };
}

/**
 * Pure chain-building step for VR laser dragging. Mirrors the exact 2D game rules:
 * - Cannot start on a universalBomb.
 * - Moving back to the second-to-last ball pops the last ball (undo).
 * - Duplicates are ignored.
 * - Only orthogonal adjacent cells (up/down/left/right) can extend the chain.
 * - Regular/colorBomb balls must match the starting ball color.
 * - universalBomb may be appended only after at least MIN_MATCH_LENGTH balls.
 */
export function applyVrChainStep(
  currentChain: readonly SelectedBallEntity[],
  board: BoardState,
  row: number,
  col: number,
  isStart: boolean,
  minMatchLength: number = MIN_MATCH_LENGTH
): { nextChain: SelectedBallEntity[]; changed: boolean; action: 'none' | 'start' | 'extend' | 'backtrack' } {
  const ball = board[row]?.[col];
  if (!ball) {
    return { nextChain: [...currentChain], changed: false, action: 'none' };
  }

  if (isStart) {
    if (ball.powerUpType === 'universalBomb') {
      return { nextChain: [], changed: currentChain.length > 0, action: 'none' };
    }
    return {
      nextChain: [{ row, col, id: ball.id, color: ball.color, powerUpType: ball.powerUpType }],
      changed: true,
      action: 'start',
    };
  }

  if (currentChain.length === 0) {
    return { nextChain: [], changed: false, action: 'none' };
  }

  const last = currentChain[currentChain.length - 1];
  if (last.row === row && last.col === col) {
    return { nextChain: [...currentChain], changed: false, action: 'none' };
  }

  if (currentChain.length > 1) {
    const prev = currentChain[currentChain.length - 2];
    if (prev.row === row && prev.col === col) {
      return {
        nextChain: currentChain.slice(0, -1),
        changed: true,
        action: 'backtrack',
      };
    }
  }

  if (currentChain.some((item) => item.row === row && item.col === col)) {
    return { nextChain: [...currentChain], changed: false, action: 'none' };
  }

  if (!isAdjacentCell(last, { row, col })) {
    return { nextChain: [...currentChain], changed: false, action: 'none' };
  }

  const canSelect =
    ball.powerUpType === 'universalBomb'
      ? currentChain.length >= minMatchLength
      : ball.color === currentChain[0].color;

  if (!canSelect) {
    return { nextChain: [...currentChain], changed: false, action: 'none' };
  }

  return {
    nextChain: [...currentChain, { row, col, id: ball.id, color: ball.color, powerUpType: ball.powerUpType }],
    changed: true,
    action: 'extend',
  };
}

/**
 * Returns the exact existing sprite image URL for PNG-based ball styles
 * (matching `components/BallCell.tsx`), or `null` for procedural 3D styles.
 */
export function getBallSpriteUrl(ballStyle: BallStyle, color: BallColor): string | null {
  const index1 = BALL_COLORS.indexOf(color) + 1;
  switch (ballStyle) {
    case 'custom_png':
      return `/images/ball_styles/custom/${color}.png`;
    case 'nintendo_png':
      return `/images/ball_styles/nintendo/nintendo${index1}.png`;
    case 'polityk_png':
      return `/images/ball_styles/polityk/polityk${index1}.png`;
    case 'flag_png':
      return `/images/ball_styles/flag/flaga${index1}.png`;
    case 'flag2_png':
      return `/images/ball_styles/flag2/flaga${index1 + 6}.png`;
    case 'wolf_png':
      return `/images/ball_styles/wolf/${color}.png`;
    case 'planet_png':
      return `/images/ball_styles/planet/${color}.png`;
    case 'fruit_png':
      return `/images/ball_styles/fruit/${color}.png`;
    case 'skull_png':
      return `/images/ball_styles/skull/${color}.png`;
    default:
      return null;
  }
}

export function shouldShowEnterVrButton(isWebXrSupported: boolean): boolean {
  return isWebXrSupported;
}
