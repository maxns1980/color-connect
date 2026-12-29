import { Ball, BoardState, Position } from '../types';

export const SHUFFLE_ANIMATION_DURATION_MS = 1000;
export const DEFAULT_MAX_SHUFFLE_ATTEMPTS = 100;

/**
 * Checks whether the board has at least one legal move: two orthogonally
 * adjacent (horizontal or vertical) non-universalBomb balls of the same color.
 */
export function hasPossibleMoves(board: BoardState): boolean {
  const rows = board.length;
  if (rows === 0) return false;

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
          return true;
        }
      }

      if (r + 1 < rows && board[r + 1]) {
        const downBall = board[r + 1][c];
        if (
          downBall &&
          downBall.powerUpType !== 'universalBomb' &&
          downBall.color === firstBall.color
        ) {
          return true;
        }
      }
    }
  }

  return false;
}

function cloneBoard(board: BoardState): BoardState {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function collectOccupied(board: BoardState): { positions: Position[]; balls: Ball[] } {
  const positions: Position[] = [];
  const balls: Ball[] = [];

  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const cell = board[r][c];
      if (cell) {
        positions.push({ row: r, col: c });
        balls.push({ ...cell });
      }
    }
  }

  return { positions, balls };
}

function fisherYatesShuffle<T>(items: T[], randomFn: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const raw = randomFn();
    const clamped = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
    const j = Math.floor(clamped * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function forceAdjacentMatchingPair(board: BoardState): boolean {
  const rows = board.length;
  let pairA: Position | null = null;
  let pairB: Position | null = null;
  const firstSeenByColor = new Map<Ball['color'], Position>();

  for (let r = 0; r < rows && !pairB; r++) {
    for (let c = 0; c < board[r].length && !pairB; c++) {
      const ball = board[r][c];
      if (!ball || ball.powerUpType === 'universalBomb') continue;
      const existing = firstSeenByColor.get(ball.color);
      if (existing) {
        pairA = existing;
        pairB = { row: r, col: c };
      } else {
        firstSeenByColor.set(ball.color, { row: r, col: c });
      }
    }
  }

  if (!pairA || !pairB) return false;

  // Find two orthogonally adjacent occupied cells
  let target1: Position | null = null;
  let target2: Position | null = null;
  for (let r = 0; r < rows && !target2; r++) {
    for (let c = 0; c < board[r].length && !target2; c++) {
      if (!board[r][c]) continue;
      if (c + 1 < board[r].length && board[r][c + 1]) {
        target1 = { row: r, col: c };
        target2 = { row: r, col: c + 1 };
      } else if (r + 1 < rows && board[r + 1]?.[c]) {
        target1 = { row: r, col: c };
        target2 = { row: r + 1, col: c };
      }
    }
  }

  if (!target1 || !target2) return false;

  const swap = (p1: Position, p2: Position) => {
    const tmp = board[p1.row][p1.col];
    board[p1.row][p1.col] = board[p2.row][p2.col];
    board[p2.row][p2.col] = tmp;
  };

  // Swap pairA into target1, updating pairB if it happened to occupy target1
  swap(pairA, target1);
  if (pairB.row === target1.row && pairB.col === target1.col) {
    pairB = { ...pairA };
  }
  swap(pairB, target2);

  return hasPossibleMoves(board);
}

export interface ShuffleResult {
  board: BoardState;
  attempts: number;
  usedFallback: boolean;
}

/**
 * Shuffles existing balls in place (preserving exact counts per color, IDs,
 * and power-up types) without mutating the input board, repeating until at
 * least one legal move exists. If random shuffles fail to produce a move
 * within maxAttempts, deterministically swaps one matching pair into adjacency.
 */
export function shuffleBoardWithMove(
  board: BoardState,
  randomFn: () => number = Math.random,
  maxAttempts: number = DEFAULT_MAX_SHUFFLE_ATTEMPTS
): ShuffleResult {
  const { positions, balls } = collectOccupied(board);
  if (positions.length < 2) {
    return { board: cloneBoard(board), attempts: 0, usedFallback: false };
  }

  const limit = Math.max(1, Math.floor(maxAttempts));
  let candidate = cloneBoard(board);

  for (let attempt = 1; attempt <= limit; attempt++) {
    const shuffledBalls = fisherYatesShuffle(balls, randomFn);
    candidate = cloneBoard(board);
    for (let i = 0; i < positions.length; i++) {
      const pos = positions[i];
      candidate[pos.row][pos.col] = shuffledBalls[i];
    }
    if (hasPossibleMoves(candidate)) {
      return { board: candidate, attempts: attempt, usedFallback: false };
    }
  }

  forceAdjacentMatchingPair(candidate);
  return { board: candidate, attempts: limit, usedFallback: true };
}

/**
 * Utility helper to count balls per color (useful for invariants and tests).
 */
export function countBallsByColor(board: BoardState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue;
      counts[cell.color] = (counts[cell.color] ?? 0) + 1;
    }
  }
  return counts;
}
