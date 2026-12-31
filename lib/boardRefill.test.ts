import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS } from '../constants';
import { Ball, BallColor, BoardState, SelectedBallEntity } from '../types';
import {
  computeRefilledBoard,
  isChainValidOnBoard,
  shouldTriggerDeferredShuffle,
} from './boardRefill';

function makeDeterministicBoard(): BoardState {
  const colors: BallColor[] = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
  const board: BoardState = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    const row: (Ball | null)[] = [];
    for (let c = 0; c < BOARD_COLS; c++) {
      row.push({
        id: `b-${r}-${c}`,
        color: colors[(r + c) % colors.length],
      });
    }
    board.push(row);
  }
  return board;
}

function makeBallFactory(prefix = 'new') {
  let seq = 0;
  return (_allowPowerUps: boolean, preventUniversalBomb: boolean): Ball => {
    seq++;
    return {
      id: `${prefix}-${seq}`,
      color: 'yellow',
      ...(seq === 1 && !preventUniversalBomb ? { powerUpType: 'universalBomb' as const } : {}),
    };
  };
}

test('computeRefilledBoard settles gravity, spawns new balls with negative fromRow, and stays immutable', () => {
  const board = makeDeterministicBoard();
  const originalTopBallId = board[0][0]!.id;
  const originalUntouchedColId = board[4][5]!.id;

  const dissolving = [
    { row: 5, col: 0 },
    { row: 6, col: 0 },
    { row: 7, col: 0 },
  ];
  const result = computeRefilledBoard(board, dissolving, makeBallFactory());

  // Input snapshot must remain untouched
  assert.equal(board[5][0]?.id, 'b-5-0');
  assert.equal(board[7][0]?.id, 'b-7-0');

  // Column 0: surviving rows 0..4 drop by 3 rows to 3..7
  assert.equal(result.board[3][0]?.id, originalTopBallId);
  assert.deepEqual(result.animatingBalls.get(originalTopBallId), { fromRow: 0 });
  assert.equal(result.board[7][0]?.id, 'b-4-0');
  assert.deepEqual(result.animatingBalls.get('b-4-0'), { fromRow: 4 });

  // Newly spawned cells at rows 0..2 get negative fromRow for falling animation
  for (let r = 0; r < 3; r++) {
    const ball = result.board[r][0]!;
    assert.ok(ball.id.startsWith('new-'));
    assert.deepEqual(result.animatingBalls.get(ball.id), { fromRow: r - BOARD_ROWS });
  }

  // Untouched column 5 has no falling entries
  assert.equal(result.board[4][5]?.id, originalUntouchedColId);
  assert.equal(result.animatingBalls.has(originalUntouchedColId), false);

  // Only one universal bomb allowed
  let ubCount = 0;
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (result.board[r][c]?.powerUpType === 'universalBomb') ubCount++;
    }
  }
  assert.equal(ubCount, 1);
  assert.equal(result.isUniversalBombOnBoard, true);
});

test('consecutive immediate moves on refilled board keep grid full with zero nulls and unique IDs', () => {
  const board = makeDeterministicBoard();
  const move1 = computeRefilledBoard(
    board,
    [
      { row: 6, col: 1 },
      { row: 7, col: 1 },
    ],
    makeBallFactory('m1')
  );

  // Immediately play move 2 on move1.board while move1 is still visually falling
  const move2 = computeRefilledBoard(
    move1.board,
    [
      { row: 4, col: 1 },
      { row: 5, col: 1 },
      { row: 5, col: 2 },
    ],
    makeBallFactory('m2')
  );

  const ids = new Set<string>();
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const cell = move2.board[r][c];
      assert.ok(cell !== null, `expected non-null cell at ${r},${c}`);
      assert.equal(ids.has(cell.id), false, `duplicate ball id ${cell.id}`);
      ids.add(cell.id);
    }
  }
  assert.equal(ids.size, BOARD_ROWS * BOARD_COLS);
});

test('isChainValidOnBoard validates live chains and rejects stale, duplicate, or invalid ones', () => {
  const board = makeDeterministicBoard();
  board[2][1] = { id: 'r1', color: 'red' };
  board[2][2] = { id: 'r2', color: 'red' };
  board[2][3] = { id: 'r3', color: 'red' };
  board[2][4] = { id: 'ub', color: 'blue', powerUpType: 'universalBomb' };

  const valid: SelectedBallEntity[] = [
    { row: 2, col: 1, id: 'r1', color: 'red' },
    { row: 2, col: 2, id: 'r2', color: 'red' },
    { row: 2, col: 3, id: 'r3', color: 'red' },
    { row: 2, col: 4, id: 'ub', color: 'blue', powerUpType: 'universalBomb' },
  ];
  assert.equal(isChainValidOnBoard(board, valid), true);

  // Too short
  assert.equal(isChainValidOnBoard(board, valid.slice(0, 1)), false);
  // Stale id after immediate refill
  assert.equal(
    isChainValidOnBoard(board, [
      { row: 2, col: 1, id: 'stale-id', color: 'red' },
      { row: 2, col: 2, id: 'r2', color: 'red' },
    ]),
    false
  );
  // Duplicate position
  assert.equal(
    isChainValidOnBoard(board, [
      { row: 2, col: 1, id: 'r1', color: 'red' },
      { row: 2, col: 1, id: 'r1', color: 'red' },
    ]),
    false
  );
  // Cannot start on universalBomb
  assert.equal(
    isChainValidOnBoard(board, [
      { row: 2, col: 4, id: 'ub', color: 'blue', powerUpType: 'universalBomb' },
      { row: 2, col: 3, id: 'r3', color: 'red' },
    ]),
    false
  );
  // Non-adjacent jump
  assert.equal(
    isChainValidOnBoard(board, [
      { row: 2, col: 1, id: 'r1', color: 'red' },
      { row: 2, col: 3, id: 'r3', color: 'red' },
    ]),
    false
  );
});

test('shouldTriggerDeferredShuffle only fires on latest generation when idle and deadlocked', () => {
  assert.equal(
    shouldTriggerDeferredShuffle({
      timerGeneration: 1,
      currentGeneration: 2,
      isDragging: false,
      hasMoves: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerDeferredShuffle({
      timerGeneration: 2,
      currentGeneration: 2,
      isDragging: true,
      hasMoves: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerDeferredShuffle({
      timerGeneration: 2,
      currentGeneration: 2,
      isDragging: false,
      hasMoves: true,
    }),
    false
  );
  assert.equal(
    shouldTriggerDeferredShuffle({
      timerGeneration: 2,
      currentGeneration: 2,
      isDragging: false,
      hasMoves: false,
    }),
    true
  );
});
