import test from 'node:test';
import assert from 'node:assert/strict';
import { Ball, BallColor, BoardState } from '../types';
import {
  SHUFFLE_ANIMATION_DURATION_MS,
  countBallsByColor,
  hasPossibleMoves,
  shuffleBoardWithMove,
} from './boardShuffle';

let nextId = 1;
function makeBall(color: BallColor, powerUpType?: Ball['powerUpType']): Ball {
  return {
    id: `b-${nextId++}`,
    color,
    ...(powerUpType ? { powerUpType } : {}),
  };
}

function makeBoard(specs: Array<Array<[BallColor, Ball['powerUpType']?] | null>>): BoardState {
  return specs.map((row) =>
    row.map((cell) => (cell ? makeBall(cell[0], cell[1]) : null))
  );
}

function collectIds(board: BoardState): string[] {
  return board
    .flat()
    .filter((cell): cell is Ball => cell !== null)
    .map((cell) => cell.id)
    .sort();
}

function createDeadlockedCheckerboard(): BoardState {
  const colors: BallColor[] = ['red', 'blue', 'green', 'yellow'];
  const board: BoardState = [];
  for (let r = 0; r < 4; r++) {
    const row: Array<Ball | null> = [];
    for (let c = 0; c < 4; c++) {
      row.push(makeBall(colors[(r + c) % colors.length]));
    }
    board.push(row);
  }
  return board;
}

test('shuffle duration is approximately 1 second', () => {
  assert.equal(SHUFFLE_ANIMATION_DURATION_MS, 1000);
});

test('hasPossibleMoves detects horizontal and vertical pairs and rejects diagonals', () => {
  // Horizontal match
  const horizontal = makeBoard([
    [['red'], ['red'], ['blue']],
    [['green'], ['yellow'], ['white']],
  ]);
  assert.equal(hasPossibleMoves(horizontal), true);

  // Vertical match
  const vertical = makeBoard([
    [['red'], ['blue'], ['green']],
    [['red'], ['yellow'], ['white']],
  ]);
  assert.equal(hasPossibleMoves(vertical), true);

  // Diagonal only -> no legal move
  const diagonalOnly = makeBoard([
    [['red'], ['blue']],
    [['blue'], ['red']],
  ]);
  assert.equal(hasPossibleMoves(diagonalOnly), false);

  // Deadlocked 4x4 checkerboard -> no legal move
  assert.equal(hasPossibleMoves(createDeadlockedCheckerboard()), false);
});

test('hasPossibleMoves ignores universalBomb pairs but counts colorBomb matches', () => {
  const universalOnly = makeBoard([
    [['red', 'universalBomb'], ['red']],
    [['blue'], ['green']],
  ]);
  assert.equal(hasPossibleMoves(universalOnly), false);

  const colorBombMatch = makeBoard([
    [['red', 'colorBomb'], ['red']],
    [['blue'], ['green']],
  ]);
  assert.equal(hasPossibleMoves(colorBombMatch), true);
});

test('shuffleBoardWithMove preserves ball counts, IDs, power-ups, and guarantees a legal move', () => {
  const board = createDeadlockedCheckerboard();
  board[0][0] = makeBall('red', 'colorBomb');
  board[3][3] = makeBall('green', 'universalBomb');

  assert.equal(hasPossibleMoves(board), false);
  const originalCounts = countBallsByColor(board);
  const originalIds = collectIds(board);
  const snapshotFirstId = board[0][0].id;

  const result = shuffleBoardWithMove(board);

  // Input board is never mutated
  assert.equal(board[0][0]?.id, snapshotFirstId);
  assert.equal(hasPossibleMoves(board), false);

  // Shuffled board has exact same balls and guarantees a move
  assert.equal(hasPossibleMoves(result.board), true);
  assert.deepEqual(countBallsByColor(result.board), originalCounts);
  assert.deepEqual(collectIds(result.board), originalIds);

  const powerUps = result.board
    .flat()
    .filter((b): b is Ball => b !== null && Boolean(b.powerUpType))
    .map((b) => b.powerUpType)
    .sort();
  assert.deepEqual(powerUps, ['colorBomb', 'universalBomb']);
  assert.ok(result.attempts >= 1);
});

test('shuffleBoardWithMove falls back deterministically when random shuffles fail to produce a move', () => {
  const board = makeBoard([
    [['red'], ['blue']],
    [['blue'], ['red']],
  ]);
  assert.equal(hasPossibleMoves(board), false);
  const originalCounts = countBallsByColor(board);
  const originalIds = collectIds(board);

  // Constant RNG leaves the checkerboard deadlocked on every random attempt
  const result = shuffleBoardWithMove(board, () => 0.999, 5);

  assert.equal(result.usedFallback, true);
  assert.equal(hasPossibleMoves(result.board), true);
  assert.deepEqual(countBallsByColor(result.board), originalCounts);
  assert.deepEqual(collectIds(result.board), originalIds);
});

test('shuffleBoardWithMove handles boards with fewer than 2 balls safely', () => {
  const single = makeBoard([[['red'], null]]);
  const res = shuffleBoardWithMove(single);
  assert.equal(hasPossibleMoves(res.board), false);
  assert.deepEqual(countBallsByColor(res.board), { red: 1 });
  assert.equal(res.attempts, 0);
});
