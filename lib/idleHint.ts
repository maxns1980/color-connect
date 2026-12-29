import { BoardState, Position } from '../types';
import { PausePhase } from './pause';

export const IDLE_HINT_DELAY_MS = 5000;

export interface IdleHintEligibility {
  languageSelected: boolean;
  gameStarted: boolean;
  isGameOver: boolean;
  timeLeft: number;
  pausePhase: PausePhase;
  isShuffling: boolean;
  isBoardUpdating: boolean;
  isDragging: boolean;
}

/**
 * Hint is allowed only during active, unobstructed gameplay.
 */
export function canShowIdleHint(ctx: IdleHintEligibility): boolean {
  return (
    ctx.languageSelected &&
    ctx.gameStarted &&
    !ctx.isGameOver &&
    ctx.timeLeft > 0 &&
    ctx.pausePhase === 'playing' &&
    !ctx.isShuffling &&
    !ctx.isBoardUpdating &&
    !ctx.isDragging
  );
}

/**
 * Returns the first valid orthogonally adjacent pair (horizontal or vertical)
 * of matching-color non-universalBomb balls, or null if no move exists.
 */
export function findHintChain(board: BoardState): Position[] | null {
  const rows = board.length;
  if (rows === 0) return null;

  for (let r = 0; r < rows; r++) {
    const row = board[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const firstBall = row[c];
      if (!firstBall || firstBall.powerUpType === 'universalBomb') continue;

      if (c + 1 < row.length) {
        const rightBall = row[c + 1];
        if (
          rightBall &&
          rightBall.powerUpType !== 'universalBomb' &&
          rightBall.color === firstBall.color
        ) {
          return [
            { row: r, col: c },
            { row: r, col: c + 1 },
          ];
        }
      }

      if (r + 1 < rows && board[r + 1]) {
        const downBall = board[r + 1][c];
        if (
          downBall &&
          downBall.powerUpType !== 'universalBomb' &&
          downBall.color === firstBall.color
        ) {
          return [
            { row: r, col: c },
            { row: r + 1, col: c },
          ];
        }
      }
    }
  }

  return null;
}

export function isHintDue(
  elapsedIdleMs: number,
  delayMs: number = IDLE_HINT_DELAY_MS
): boolean {
  return Number.isFinite(elapsedIdleMs) && elapsedIdleMs >= delayMs;
}

export interface IdleHintTracker {
  reset: (nowMs: number) => void;
  clear: () => void;
  getElapsed: (nowMs: number) => number;
  shouldShow: (nowMs: number, ctx: IdleHintEligibility) => boolean;
}

/**
 * Tracks elapsed idle time since the last player interaction/refill and
 * determines whether a hint should be displayed.
 */
export function createIdleHintTracker(delayMs: number = IDLE_HINT_DELAY_MS): IdleHintTracker {
  let lastActivityMs: number | null = null;

  return {
    reset(nowMs: number) {
      lastActivityMs = nowMs;
    },
    clear() {
      lastActivityMs = null;
    },
    getElapsed(nowMs: number): number {
      if (lastActivityMs === null) return 0;
      return Math.max(0, nowMs - lastActivityMs);
    },
    shouldShow(nowMs: number, ctx: IdleHintEligibility): boolean {
      if (lastActivityMs === null || !canShowIdleHint(ctx)) return false;
      return isHintDue(nowMs - lastActivityMs, delayMs);
    },
  };
}
