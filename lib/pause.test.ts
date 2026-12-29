import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENIC_BACKGROUNDS } from './backgrounds';
import {
  RESUME_COUNTDOWN_SECONDS,
  canTogglePause,
  getNextPausePhaseOnShortcut,
  getOpaquePausePanelBackground,
  isBoardCovered,
  isPauseShortcutKey,
  isTimerActive,
  shouldIgnorePauseKey,
  shouldPauseMusic,
} from './pause';

test('resume countdown lasts 3 seconds', () => {
  assert.equal(RESUME_COUNTDOWN_SECONDS, 3);
});

test('canTogglePause only during active gameplay', () => {
  assert.equal(
    canTogglePause({ languageSelected: true, gameStarted: true, isGameOver: false, timeLeft: 45 }),
    true
  );
  assert.equal(
    canTogglePause({ languageSelected: false, gameStarted: true, isGameOver: false, timeLeft: 45 }),
    false
  );
  assert.equal(
    canTogglePause({ languageSelected: true, gameStarted: false, isGameOver: false, timeLeft: 45 }),
    false
  );
  assert.equal(
    canTogglePause({ languageSelected: true, gameStarted: true, isGameOver: true, timeLeft: 45 }),
    false
  );
  assert.equal(
    canTogglePause({ languageSelected: true, gameStarted: true, isGameOver: false, timeLeft: 0 }),
    false
  );
});

test('board stays covered and music stays paused during pause and 3-2-1 countdown', () => {
  assert.equal(isBoardCovered('playing'), false);
  assert.equal(isBoardCovered('paused'), true);
  assert.equal(isBoardCovered('resuming'), true);

  assert.equal(shouldPauseMusic('playing'), false);
  assert.equal(shouldPauseMusic('paused'), true);
  assert.equal(shouldPauseMusic('resuming'), true);
});

test('timer only runs in playing phase during an active game', () => {
  const base = { languageSelected: true, gameStarted: true, isGameOver: false, timeLeft: 30 };
  assert.equal(isTimerActive({ ...base, pausePhase: 'playing' }), true);
  assert.equal(isTimerActive({ ...base, pausePhase: 'paused' }), false);
  assert.equal(isTimerActive({ ...base, pausePhase: 'resuming' }), false);
  assert.equal(isTimerActive({ ...base, timeLeft: 0, pausePhase: 'playing' }), false);
});

test('pause shortcut matches Esc and P (case-insensitive) and ignores form inputs', () => {
  assert.equal(isPauseShortcutKey('Escape'), true);
  assert.equal(isPauseShortcutKey('p'), true);
  assert.equal(isPauseShortcutKey('P'), true);
  assert.equal(isPauseShortcutKey('Enter'), false);
  assert.equal(isPauseShortcutKey(' '), false);

  assert.equal(shouldIgnorePauseKey(null), false);
  assert.equal(shouldIgnorePauseKey({ tagName: 'DIV' }), false);
  assert.equal(shouldIgnorePauseKey({ tagName: 'BUTTON' }), false);
  assert.equal(shouldIgnorePauseKey({ tagName: 'input' }), true);
  assert.equal(shouldIgnorePauseKey({ tagName: 'TEXTAREA' }), true);
  assert.equal(shouldIgnorePauseKey({ tagName: 'SELECT' }), true);
  assert.equal(shouldIgnorePauseKey({ tagName: 'DIV', isContentEditable: true }), true);
});

test('shortcut transitions playing -> paused -> resuming without interrupting countdown', () => {
  assert.equal(getNextPausePhaseOnShortcut('playing'), 'paused');
  assert.equal(getNextPausePhaseOnShortcut('paused'), 'resuming');
  assert.equal(getNextPausePhaseOnShortcut('resuming'), 'resuming');
});

test('getOpaquePausePanelBackground returns opaque theme-matched gradients without rgba alpha', () => {
  const fallbackBg = getOpaquePausePanelBackground(null);
  assert.ok(fallbackBg.includes('gradient'));
  assert.equal(fallbackBg.includes('rgba'), false);
  assert.equal(fallbackBg.includes('transparent'), false);

  for (const theme of SCENIC_BACKGROUNDS) {
    const bg = getOpaquePausePanelBackground(theme);
    assert.equal(bg, theme.fallbackGradient);
    assert.equal(bg.includes('rgba'), false);
    assert.equal(bg.includes('transparent'), false);
  }
});
