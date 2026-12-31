import { BOARD_COLS, BOARD_ROWS, MIN_MATCH_LENGTH } from '../constants';
import { Ball, BoardState, Position, SelectedBallEntity } from '../types';

export interface RefillResult {
  board: BoardState;
  animatingBalls: Map<string, { fromRow: number }>;
  isUniversalBombOnBoard: boolean;
}

export function isAdjacentCell(pos1: Position, pos2: Position): boolean {
  const dr = Math.abs(pos1.row - pos2.row);
  const dc = Math.abs(pos1.col - pos2.col);
  return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
}

/**
 * Validates that a selected chain is legally formed and still matches the live
 * board cells (guards against stale refs, duplicate cells, or overlapping rapid moves).
 */
export function isChainValidOnBoard(
  board: BoardState,
  chain: readonly SelectedBallEntity[],
  minMatchLength: number = MIN_MATCH_LENGTH
): boolean {
  if (chain.length < minMatchLength) return false;
  const first = chain[0];
  if (first.powerUpType === 'universalBomb') return false;

  const seen = new Set<string>();
  for (let i = 0; i < chain.length; i++) {
    const item = chain[i];
    if (
      item.row < 0 ||
      item.row >= BOARD_ROWS ||
      item.col < 0 ||
      item.col >= BOARD_COLS
    ) {
      return false;
    }

    const posKey = `${item.row}-${item.col}`;
    if (seen.has(posKey)) return false;
    seen.add(posKey);

    const cell = board[item.row]?.[item.col];
    if (!cell || cell.id !== item.id || cell.color !== item.color) {
      return false;
    }
    if ((cell.powerUpType ?? undefined) !== (item.powerUpType ?? undefined)) {
      return false;
    }

    if (i > 0) {
      if (!isAdjacentCell(chain[i - 1], item)) return false;
      if (item.powerUpType === 'universalBomb') {
        // Universal bombs may only be appended once minMatchLength balls are selected.
        if (i < minMatchLength) return false;
      } else if (item.color !== first.color) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Pure gravity & refill transition that returns a brand-new settled board
 * without mutating the input snapshot (so explosion effects can read the
 * pre-explosion state safely while the player immediately drags their next chain).
 */
export function computeRefilledBoard(
  board: BoardState,
  dissolvingPositions: readonly Position[],
  generateBall: (allowPowerUps: boolean, preventUniversalBomb: boolean) => Ball
): RefillResult {
  const newBoard: BoardState = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  for (const pos of dissolvingPositions) {
    if (newBoard[pos.row]?.[pos.col] !== undefined) {
      newBoard[pos.row][pos.col] = null;
    }
  }

  const animatingBalls = new Map<string, { fromRow: number }>();

  for (let c = 0; c < BOARD_COLS; c++) {
    let writeRow = BOARD_ROWS - 1;
    for (let r = BOARD_ROWS - 1; r >= 0; r--) {
      if (newBoard[r][c] !== null) {
        const ballToMove = newBoard[r][c]!;
        if (r !== writeRow) {
          animatingBalls.set(ballToMove.id, { fromRow: r });
          newBoard[writeRow][c] = ballToMove;
          newBoard[r][c] = null;
        }
        writeRow--;
      }
    }
  }

  let isUniversalBombOnBoard = false;
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (newBoard[r][c]?.powerUpType === 'universalBomb') {
        isUniversalBombOnBoard = true;
        break;
      }
    }
    if (isUniversalBombOnBoard) break;
  }

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (newBoard[r][c] === null) {
        const newBall = generateBall(true, isUniversalBombOnBoard);
        newBoard[r][c] = newBall;
        if (newBall.powerUpType === 'universalBomb') {
          isUniversalBombOnBoard = true;
        }
        animatingBalls.set(newBall.id, { fromRow: r - BOARD_ROWS });
      }
    }
  }

  return { board: newBoard, animatingBalls, isUniversalBombOnBoard };
}

/**
 * Guards deferred deadlock shuffling so an older falling animation timer never
 * interrupts a newer consecutive move or active drag gesture.
 */
export function shouldTriggerDeferredShuffle(params: {
  timerGeneration: number;
  currentGeneration: number;
  isDragging: boolean;
  hasMoves: boolean;
}): boolean {
  if (params.timerGeneration !== params.currentGeneration) return false;
  if (params.isDragging) return false;
  return !params.hasMoves;
}
