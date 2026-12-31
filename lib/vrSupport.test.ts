import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS } from '../constants';
import { Ball, BallColor, BoardState, SelectedBallEntity } from '../types';
import {
  VR_CELL_SIZE,
  applyVrChainStep,
  checkImmersiveVrSupport,
  getBallSpriteUrl,
  getBoardCellLocalPosition,
  mapLocalPointToBoardCell,
  shouldShowEnterVrButton,
} from './vrSupport';

function makeBoard(colors: BallColor[][], bombs?: Record<string, 'colorBomb' | 'universalBomb'>): BoardState {
  return Array.from({ length: BOARD_ROWS }, (_, r) =>
    Array.from({ length: BOARD_COLS }, (_, c): Ball => ({
      id: `b-${r}-${c}`,
      color: colors[r]?.[c] ?? 'blue',
      powerUpType: bombs?.[`${r}-${c}`],
    }))
  );
}

test('checkImmersiveVrSupport returns false when navigator.xr is missing or throws', async () => {
  assert.equal(await checkImmersiveVrSupport(undefined), false);
  assert.equal(await checkImmersiveVrSupport({}), false);
  assert.equal(
    await checkImmersiveVrSupport({
      xr: {
        isSessionSupported: async () => {
          throw new Error('blocked');
        },
      },
    }),
    false
  );
});

test('checkImmersiveVrSupport queries immersive-vr mode cleanly', async () => {
  let queriedMode = '';
  const supported = await checkImmersiveVrSupport({
    xr: {
      isSessionSupported: async (mode: string) => {
        queriedMode = mode;
        return mode === 'immersive-vr';
      },
    },
  });
  assert.equal(supported, true);
  assert.equal(queriedMode, 'immersive-vr');
  assert.equal(shouldShowEnterVrButton(supported), true);
  assert.equal(shouldShowEnterVrButton(false), false);
});

test('getBoardCellLocalPosition and mapLocalPointToBoardCell round-trip every cell', () => {
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const pos = getBoardCellLocalPosition(r, c, VR_CELL_SIZE);
      const mapped = mapLocalPointToBoardCell(pos.x, pos.y, VR_CELL_SIZE);
      assert.deepEqual(mapped, { row: r, col: c });
    }
  }
  assert.equal(mapLocalPointToBoardCell(-10, 0, VR_CELL_SIZE), null);
  assert.equal(mapLocalPointToBoardCell(0, 10, VR_CELL_SIZE), null);
});

test('applyVrChainStep enforces same rules as 2D (start, extend, undo, diagonal reject, bomb rules)', () => {
  const board = makeBoard(
    [
      ['red', 'red', 'red', 'green', 'blue', 'yellow'],
      ['red', 'blue', 'red', 'green', 'blue', 'yellow'],
    ],
    {
      '0-2': 'universalBomb',
      '0-1': 'colorBomb',
    }
  );

  // Cannot start on universal bomb
  const blockedStart = applyVrChainStep([], board, 0, 2, true);
  assert.equal(blockedStart.action, 'none');
  assert.equal(blockedStart.nextChain.length, 0);

  // Start on red (0,0)
  const step1 = applyVrChainStep([], board, 0, 0, true);
  assert.equal(step1.action, 'start');
  assert.equal(step1.nextChain.length, 1);

  // Diagonal jump rejected
  const diag = applyVrChainStep(step1.nextChain, board, 1, 1, false);
  assert.equal(diag.changed, false);

  // Universal bomb too early (length 1 < 2) rejected
  const earlyBomb = applyVrChainStep(step1.nextChain, board, 0, 2, false);
  assert.equal(earlyBomb.changed, false);

  // Extend to adjacent colorBomb (0,1) of same color
  const step2 = applyVrChainStep(step1.nextChain, board, 0, 1, false);
  assert.equal(step2.action, 'extend');
  assert.equal(step2.nextChain.length, 2);

  // Extend to universalBomb (0,2) now that chain length >= 2
  const step3 = applyVrChainStep(step2.nextChain, board, 0, 2, false);
  assert.equal(step3.action, 'extend');
  assert.equal(step3.nextChain.length, 3);

  // Backtrack to (0,1) pops (0,2)
  const back = applyVrChainStep(step3.nextChain, board, 0, 1, false);
  assert.equal(back.action, 'backtrack');
  assert.equal(back.nextChain.length, 2);
  assert.equal(back.nextChain[1].col, 1);

  // Duplicate cell ignored
  const dup = applyVrChainStep(step3.nextChain, board, 0, 0, false);
  assert.equal(dup.changed, false);

  // Different color rejected
  const wrongColor = applyVrChainStep(step1.nextChain, board, 0, 3, false);
  assert.equal(wrongColor.changed, false);
  assert.ok(step3.nextChain.every((s: SelectedBallEntity) => Boolean(s.id)));
});

test('getBallSpriteUrl returns matching PNG paths and null for procedural styles', () => {
  assert.equal(getBallSpriteUrl('default', 'red'), null);
  assert.equal(getBallSpriteUrl('heart', 'blue'), null);
  assert.equal(getBallSpriteUrl('gemstone', 'green'), null);
  assert.equal(getBallSpriteUrl('square', 'yellow'), null);
  assert.equal(getBallSpriteUrl('wolf_png', 'yellow'), '/images/ball_styles/wolf/yellow.png');
  assert.equal(getBallSpriteUrl('planet_png', 'blue'), '/images/ball_styles/planet/blue.png');
  assert.equal(getBallSpriteUrl('fruit_png', 'red'), '/images/ball_styles/fruit/red.png');
  assert.equal(getBallSpriteUrl('skull_png', 'green'), '/images/ball_styles/skull/green.png');
  assert.equal(getBallSpriteUrl('nintendo_png', 'yellow'), '/images/ball_styles/nintendo/nintendo1.png');
  assert.equal(getBallSpriteUrl('flag2_png', 'yellow'), '/images/ball_styles/flag2/flaga7.png');
});
