import { BALL_COLORS, BOARD_COLS, BOARD_ROWS, COLOR_BOMB_SPAWN_CHANCE, UNIVERSAL_BOMB_SPAWN_CHANCE } from '../constants';
import { Ball, BoardState, CellState } from '../types';
import { hasPossibleMoves, shuffleBoardWithMove } from './boardShuffle';

export type GameMode = 'normal' | 'daily';

export const DAILY_STREAK_STORAGE_KEY = 'colorConnectDailyStreak';

export interface DailyStreakState {
  lastCompletedDate: string | null;
  streak: number;
}

const UTC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns the UTC calendar date string in YYYY-MM-DD format.
 */
export function getUtcDateString(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidUtcDateString(value: string): boolean {
  if (!UTC_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

/**
 * Returns the UTC date string immediately preceding the given YYYY-MM-DD date.
 */
export function getPreviousUtcDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d) - 86_400_000);
  return getUtcDateString(prev);
}

/**
 * Deterministic 32-bit FNV-1a hash of a date string for PRNG seeding.
 */
export function hashDateSeed(dateStr: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 seeded PRNG returning deterministic floats in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDailyRng(dateStr: string): () => number {
  return createSeededRng(hashDateSeed(dateStr));
}

export function generateSeededBall(
  rng: () => number,
  allowPowerUps: boolean = true,
  preventUniversalBomb: boolean = false,
  idFactory: () => string = () => crypto.randomUUID()
): Ball {
  const color = BALL_COLORS[Math.floor(rng() * BALL_COLORS.length)];
  let powerUpType: Ball['powerUpType'] | undefined = undefined;

  if (allowPowerUps) {
    const rand = rng();
    if (rand < COLOR_BOMB_SPAWN_CHANCE) {
      powerUpType = 'colorBomb';
    } else if (rand < COLOR_BOMB_SPAWN_CHANCE + UNIVERSAL_BOMB_SPAWN_CHANCE && !preventUniversalBomb) {
      powerUpType = 'universalBomb';
    }
  }

  return {
    id: idFactory(),
    color,
    ...(powerUpType ? { powerUpType } : {}),
  };
}

/**
 * Generates the initial 8x6 board deterministically from a seeded RNG.
 * Guarantees at least one legal move.
 */
export function createSeededInitialBoard(
  rng: () => number,
  idFactory: () => string = () => crypto.randomUUID()
): BoardState {
  let board: BoardState;
  let hasMoves = false;
  let attempts = 0;

  do {
    board = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      const row: CellState[] = [];
      for (let c = 0; c < BOARD_COLS; c++) {
        row.push(generateSeededBall(rng, false, false, idFactory));
      }
      board.push(row);
    }
    hasMoves = hasPossibleMoves(board);
    attempts++;
  } while (!hasMoves && attempts < 100);

  if (!hasMoves) {
    return shuffleBoardWithMove(board, rng).board;
  }
  return board;
}

export function parseDailyStreak(raw: string | null): DailyStreakState {
  if (!raw) return { lastCompletedDate: null, streak: 0 };
  try {
    const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
    const lastCompletedDate =
      typeof parsed?.lastCompletedDate === 'string' && isValidUtcDateString(parsed.lastCompletedDate)
        ? parsed.lastCompletedDate
        : null;
    const streak =
      typeof parsed?.streak === 'number' && Number.isInteger(parsed.streak) && parsed.streak >= 0
        ? parsed.streak
        : 0;
    if (!lastCompletedDate || streak === 0) {
      return { lastCompletedDate: null, streak: 0 };
    }
    return { lastCompletedDate, streak };
  } catch {
    return { lastCompletedDate: null, streak: 0 };
  }
}

/**
 * Returns the active streak count to show in the menu UI for `todayUtc`.
 * Drops to 0 if the player missed a full UTC day.
 */
export function getVisibleStreakCount(state: DailyStreakState, todayUtc: string): number {
  if (!state.lastCompletedDate || state.streak <= 0) return 0;
  if (
    state.lastCompletedDate === todayUtc ||
    state.lastCompletedDate === getPreviousUtcDateString(todayUtc)
  ) {
    return state.streak;
  }
  return 0;
}

/**
 * Updates the daily challenge streak upon completing a daily round (time's up).
 * - Today after yesterday -> streak + 1
 * - Today again -> unchanged
 * - First completion or after a gap -> 1
 */
export function updateDailyStreak(state: DailyStreakState, todayUtc: string): DailyStreakState {
  if (state.lastCompletedDate === todayUtc) {
    return {
      lastCompletedDate: state.lastCompletedDate,
      streak: Math.max(1, state.streak),
    };
  }
  if (state.lastCompletedDate === getPreviousUtcDateString(todayUtc)) {
    return {
      lastCompletedDate: todayUtc,
      streak: Math.max(0, state.streak) + 1,
    };
  }
  return {
    lastCompletedDate: todayUtc,
    streak: 1,
  };
}
