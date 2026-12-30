import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS } from '../constants';
import { BoardState } from '../types';
import { hasPossibleMoves } from './boardShuffle';
import {
  createDailyRng,
  createSeededInitialBoard,
  generateSeededBall,
  getPreviousUtcDateString,
  getUtcDateString,
  getVisibleStreakCount,
  isValidUtcDateString,
  parseDailyStreak,
  updateDailyStreak,
} from './dailyChallenge';

function boardColorsSignature(board: BoardState): string {
  return board
    .map((row) => row.map((cell) => (cell ? `${cell.color}:${cell.powerUpType ?? ''}` : 'empty')).join(','))
    .join('|');
}

function makeCounterIdFactory() {
  let n = 0;
  return () => `id-${++n}`;
}

test('getUtcDateString returns YYYY-MM-DD in UTC regardless of time of day', () => {
  assert.equal(getUtcDateString(new Date('2026-12-29T00:00:00Z')), '2026-12-29');
  assert.equal(getUtcDateString(new Date('2026-12-29T23:59:59Z')), '2026-12-29');
  assert.equal(getUtcDateString(new Date('2026-01-01T00:30:00+02:00')), '2025-12-31');

  assert.equal(getPreviousUtcDateString('2026-12-29'), '2026-12-28');
  assert.equal(getPreviousUtcDateString('2026-01-01'), '2025-12-31');
  assert.equal(getPreviousUtcDateString('2024-03-01'), '2024-02-29'); // leap year

  assert.equal(isValidUtcDateString('2026-12-29'), true);
  assert.equal(isValidUtcDateString('2026-02-30'), false);
  assert.equal(isValidUtcDateString('29.12.2026'), false);
});

test('same date yields identical initial board and refill sequence; different date yields different board', () => {
  const rngA = createDailyRng('2026-12-29');
  const rngB = createDailyRng('2026-12-29');
  const rngOther = createDailyRng('2026-12-30');

  const boardA = createSeededInitialBoard(rngA, makeCounterIdFactory());
  const boardB = createSeededInitialBoard(rngB, makeCounterIdFactory());
  const boardOther = createSeededInitialBoard(rngOther, makeCounterIdFactory());

  assert.equal(boardA.length, BOARD_ROWS);
  assert.equal(boardA[0].length, BOARD_COLS);
  assert.equal(hasPossibleMoves(boardA), true);
  assert.equal(hasPossibleMoves(boardOther), true);

  assert.equal(boardColorsSignature(boardA), boardColorsSignature(boardB));
  assert.notEqual(boardColorsSignature(boardA), boardColorsSignature(boardOther));

  // Verify refill sequence is also deterministic for the same date
  const seqA = Array.from({ length: 25 }, () => generateSeededBall(rngA, true, false, makeCounterIdFactory()));
  const seqB = Array.from({ length: 25 }, () => generateSeededBall(rngB, true, false, makeCounterIdFactory()));
  const seqOther = Array.from({ length: 25 }, () => generateSeededBall(rngOther, true, false, makeCounterIdFactory()));

  assert.deepEqual(
    seqA.map((b) => [b.color, b.powerUpType ?? null]),
    seqB.map((b) => [b.color, b.powerUpType ?? null])
  );
  assert.notDeepEqual(
    seqA.map((b) => [b.color, b.powerUpType ?? null]),
    seqOther.map((b) => [b.color, b.powerUpType ?? null])
  );
});

test('daily streak updates correctly for first play, consecutive day, same day, and after gap', () => {
  // First completion ever
  const s1 = updateDailyStreak({ lastCompletedDate: null, streak: 0 }, '2026-12-27');
  assert.deepEqual(s1, { lastCompletedDate: '2026-12-27', streak: 1 });

  // Playing again same day does not change streak
  const s1Repeat = updateDailyStreak(s1, '2026-12-27');
  assert.deepEqual(s1Repeat, { lastCompletedDate: '2026-12-27', streak: 1 });

  // Next day increments streak
  const s2 = updateDailyStreak(s1Repeat, '2026-12-28');
  assert.deepEqual(s2, { lastCompletedDate: '2026-12-28', streak: 2 });

  // Gap of 2 days resets streak to 1
  const sReset = updateDailyStreak(s2, '2026-12-30');
  assert.deepEqual(sReset, { lastCompletedDate: '2026-12-30', streak: 1 });

  // Visible streak stays active today and yesterday, drops to 0 after a gap
  assert.equal(getVisibleStreakCount(s2, '2026-12-28'), 2);
  assert.equal(getVisibleStreakCount(s2, '2026-12-29'), 2);
  assert.equal(getVisibleStreakCount(s2, '2026-12-30'), 0);
});

test('parseDailyStreak handles missing or invalid localStorage values safely', () => {
  assert.deepEqual(parseDailyStreak(null), { lastCompletedDate: null, streak: 0 });
  assert.deepEqual(parseDailyStreak('not-json'), { lastCompletedDate: null, streak: 0 });
  assert.deepEqual(parseDailyStreak(JSON.stringify({ lastCompletedDate: 'bad', streak: 5 })), {
    lastCompletedDate: null,
    streak: 0,
  });
  assert.deepEqual(parseDailyStreak(JSON.stringify({ lastCompletedDate: '2026-12-29', streak: -1 })), {
    lastCompletedDate: null,
    streak: 0,
  });
  assert.deepEqual(parseDailyStreak(JSON.stringify({ lastCompletedDate: '2026-12-29', streak: 4 })), {
    lastCompletedDate: '2026-12-29',
    streak: 4,
  });
});
