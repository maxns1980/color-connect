import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RESTART_CONFIRM_WINDOW_MS,
  createRestartConfirmation,
  isRestartShortcutKey,
  shouldIgnoreRestartKey,
} from './restart';

test('restart confirmation window is 3 seconds', () => {
  assert.equal(RESTART_CONFIRM_WINDOW_MS, 3000);
});

test('first press arms without restarting; second press within 3s confirms restart', () => {
  const confirm = createRestartConfirmation();

  assert.equal(confirm.isArmed(0), false);
  assert.equal(confirm.press(1000), 'armed');
  assert.equal(confirm.isArmed(1000), true);
  assert.equal(confirm.isArmed(3999), true);

  assert.equal(confirm.press(2500), 'confirmed');
  assert.equal(confirm.isArmed(2500), false);
});

test('after 3 seconds confirmation expires and requires confirmation again', () => {
  const confirm = createRestartConfirmation();

  assert.equal(confirm.press(1000), 'armed');
  assert.equal(confirm.isArmed(3999), true);
  assert.equal(confirm.isArmed(4000), false);

  // At exactly 3000 ms later it has expired -> arms again instead of restarting
  assert.equal(confirm.press(4000), 'armed');
  assert.equal(confirm.isArmed(4000), true);
  assert.equal(confirm.press(5500), 'confirmed');
});

test('reset clears pending confirmation immediately', () => {
  const confirm = createRestartConfirmation();

  assert.equal(confirm.press(1000), 'armed');
  assert.equal(confirm.isArmed(1500), true);

  confirm.reset();
  assert.equal(confirm.isArmed(1500), false);
  assert.equal(confirm.press(1600), 'armed');
});

test('restart shortcut matches R (case-insensitive) and ignores form inputs', () => {
  assert.equal(isRestartShortcutKey('r'), true);
  assert.equal(isRestartShortcutKey('R'), true);
  assert.equal(isRestartShortcutKey('p'), false);
  assert.equal(isRestartShortcutKey('Escape'), false);

  assert.equal(shouldIgnoreRestartKey(null), false);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'DIV' }), false);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'BUTTON' }), false);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'input' }), true);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'TEXTAREA' }), true);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'SELECT' }), true);
  assert.equal(shouldIgnoreRestartKey({ tagName: 'DIV', isContentEditable: true }), true);
});
