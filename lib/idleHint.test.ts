import test from 'node:test';
import assert from 'node:assert/strict';
import { Ball, BallColor, BoardState } from '../types';
import {
  IDLE_HINT_DELAY_MS,
  IdleHintEligibility,
  canShowIdleHint,
  createIdleHintTracker,
  findHintChain,
  isHintDue,
} from './idleHint';

let nextId = 1;
function makeBall(color: BallColor, powerUpType?: Ball['powerUpType']): Ball {
  return {
    id: `h-${nextId++}`,
    color,
    ...(powerUpType ? { powerUpType } : {}),
  };
}

function makeBoard(specs: Array<Array<[BallColor, Ball['powerUpType']?] | null>>): BoardState {
  return specs.map((row) =>
    row.map((cell) => (cell ? makeBall(cell[0], cell[1]) : null))
  );
}

const activeCtx: IdleHintEligibility = {
  languageSelected: true,
  gameStarted: true,
  isGameOver: false,
  timeLeft: 45,
  pausePhase: 'playing',
  isShuffling: false,
  isBoardUpdating: false,
  isDragging: false,
};

test('idle hint delay is 5 seconds', () => {
  assert.equal(IDLE_HINT_DELAY_MS, 5000);
});

test('findHintChain returns first horizontal or vertical matching pair', () => {
  const horizontal = makeBoard([
    [['blue'], ['red'], ['red']],
    [['green'], ['yellow'], ['white']],
  ]);
  assert.deepEqual(findHintChain(horizontal), [
    { row: 0, col: 1 },
    { row: 0, col: 2 },
  ]);

  const vertical = makeBoard([
    [['blue'], ['green'], ['yellow']],
    [['white'], ['green'], ['red']],
  ]);
  assert.deepEqual(findHintChain(vertical), [
    { row: 0, col: 1 },
    { row: 1, col: 1 },
  ]);
});

test('findHintChain ignores diagonals and universalBombs, allows colorBombs, returns null on deadlock', () => {
  const diagonalOnly = makeBoard([
    [['red'], ['blue']],
    [['blue'], ['red']],
  ]);
  assert.equal(findHintChain(diagonalOnly), null);

  const universalBombPair = makeBoard([
    [['red', 'universalBomb'], ['red']],
    [['blue'], ['green']],
  ]);
  assert.equal(findHintChain(universalBombPair), null);

  const colorBombPair = makeBoard([
    [['red', 'colorBomb'], ['red']],
    [['blue'], ['green']],
  ]);
  assert.deepEqual(findHintChain(colorBombPair), [
    { row: 0, col: 0 },
    { row: 0, col: 1 },
  ]);

  assert.equal(findHintChain([]), null);
});

test('no hint before 5 seconds and hint appears at or after 5 seconds', () => {
  assert.equal(isHintDue(0), false);
  assert.equal(isHintDue(4999), false);
  assert.equal(isHintDue(5000), true);
  assert.equal(isHintDue(7200), true);

  const tracker = createIdleHintTracker();
  tracker.reset(1000);
  assert.equal(tracker.shouldShow(5999, activeCtx), false);
  assert.equal(tracker.shouldShow(6000, activeCtx), true);
});

test('tracker resets idle timer after a move and suppresses hint in disallowed states', () => {
  const tracker = createIdleHintTracker();
  tracker.reset(0);
  assert.equal(tracker.shouldShow(5000, activeCtx), true);

  // Move occurs at t=5200 -> counter resets
  tracker.reset(5200);
  assert.equal(tracker.getElapsed(5200), 0);
  assert.equal(tracker.shouldShow(9999, activeCtx), false);
  assert.equal(tracker.shouldShow(10200, activeCtx), true);

  // Disallowed states never show hint even after 5+ seconds
  assert.equal(canShowIdleHint({ ...activeCtx, pausePhase: 'paused' }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, pausePhase: 'resuming' }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, isShuffling: true }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, isBoardUpdating: true }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, isDragging: true }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, gameStarted: false }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, isGameOver: true }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, timeLeft: 0 }), false);
  assert.equal(canShowIdleHint({ ...activeCtx, languageSelected: false }), false);

  assert.equal(tracker.shouldShow(12000, { ...activeCtx, pausePhase: 'paused' }), false);
  assert.equal(tracker.shouldShow(12000, { ...activeCtx, pausePhase: 'resuming' }), false);
  assert.equal(tracker.shouldShow(12000, { ...activeCtx, isShuffling: true }), false);
  assert.equal(tracker.shouldShow(12000, { ...activeCtx, isDragging: true }), false);

  tracker.clear();
  assert.equal(tracker.shouldShow(20000, activeCtx), false);
});
