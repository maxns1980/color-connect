import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMBO_DURATION_MS,
  COMBO_MAX_MULTIPLIER,
  advanceComboRemaining,
  applyComboMatch,
  createInitialComboState,
  expireComboState,
  getComboDisplayText,
  getComboMultiplierForCount,
  getComboThemeColors,
  isComboBarVisible,
  isComboOverlayVisible,
} from './combo';

test('initial combo state is inactive with x1 multiplier and 4s duration configured', () => {
  assert.equal(COMBO_DURATION_MS, 4000);
  const state = createInitialComboState();
  assert.equal(state.count, 0);
  assert.equal(state.multiplier, 1);
  assert.equal(state.remainingMs, 0);
  assert.equal(isComboBarVisible(state), false);
  assert.equal(isComboOverlayVisible(state), false);
});

test('2-ball chains do not start, increment, or refresh combo', () => {
  const initial = createInitialComboState();
  const fromIdle = applyComboMatch(initial, 2);
  assert.equal(fromIdle.triggeredOrRefreshed, false);
  assert.equal(fromIdle.appliedMultiplier, 1);
  assert.equal(fromIdle.nextState.count, 0);
  assert.equal(fromIdle.nextState.remainingMs, 0);

  const started = applyComboMatch(initial, 3).nextState;
  const elapsed = advanceComboRemaining(started, 1500);
  assert.equal(elapsed.remainingMs, COMBO_DURATION_MS - 1500);

  const twoBallDuringCombo = applyComboMatch(elapsed, 2);
  assert.equal(twoBallDuringCombo.triggeredOrRefreshed, false);
  assert.equal(twoBallDuringCombo.appliedMultiplier, 1);
  assert.equal(twoBallDuringCombo.nextState.count, 1);
  assert.equal(twoBallDuringCombo.nextState.remainingMs, COMBO_DURATION_MS - 1500);
});

test('3+ ball chains show COMBO on 1st match, progress x2..x6, and refresh full 4s', () => {
  let state = createInitialComboState();

  // 1st chain of 3+ starts combo timer and immediately shows "COMBO" overlay + bar
  const m1 = applyComboMatch(state, 3);
  state = m1.nextState;
  assert.equal(m1.appliedMultiplier, 1);
  assert.equal(state.count, 1);
  assert.equal(state.remainingMs, 4000);
  assert.equal(isComboBarVisible(state), true);
  assert.equal(isComboOverlayVisible(state), true);
  assert.equal(getComboDisplayText(state), 'COMBO');
  assert.ok(state.bumpNonce >= 1);

  // Advance 3.2s (within 4s window) and connect another 3+ -> COMBO x2 & full 4s reset
  state = advanceComboRemaining(state, 3200);
  assert.equal(state.remainingMs, 800);
  assert.equal(isComboOverlayVisible(state), true);
  const m2 = applyComboMatch(state, 4);
  state = m2.nextState;
  assert.equal(m2.appliedMultiplier, 2);
  assert.equal(m2.displayedLevelUp, true);
  assert.equal(state.count, 2);
  assert.equal(state.multiplier, 2);
  assert.equal(state.remainingMs, 4000);
  assert.equal(isComboOverlayVisible(state), true);
  assert.equal(getComboDisplayText(state), 'COMBO x2');

  // 3rd -> COMBO x3
  const m3 = applyComboMatch(state, 3);
  state = m3.nextState;
  assert.equal(m3.appliedMultiplier, 3);
  assert.equal(state.multiplier, 3);
  assert.equal(getComboDisplayText(state), 'COMBO x3');

  // 4th -> COMBO x4
  const m4 = applyComboMatch(state, 5);
  state = m4.nextState;
  assert.equal(m4.appliedMultiplier, 4);
  assert.equal(state.multiplier, 4);
  assert.equal(getComboDisplayText(state), 'COMBO x4');

  // 5th -> COMBO x5
  const m5 = applyComboMatch(state, 6);
  state = m5.nextState;
  assert.equal(m5.appliedMultiplier, 5);
  assert.equal(state.multiplier, 5);
  assert.equal(getComboDisplayText(state), 'COMBO x5');

  // 6th -> COMBO x6 (new max multiplier)
  const m6 = applyComboMatch(state, 4);
  state = m6.nextState;
  assert.equal(COMBO_MAX_MULTIPLIER, 6);
  assert.equal(m6.appliedMultiplier, 6);
  assert.equal(m6.displayedLevelUp, true);
  assert.equal(state.multiplier, COMBO_MAX_MULTIPLIER);
  assert.equal(getComboDisplayText(state), 'COMBO x6');

  // 7th stays capped at x6 while still incrementing count & refreshing 4s timer/bump
  const prevBump = state.bumpNonce;
  state = advanceComboRemaining(state, 2500);
  const m7 = applyComboMatch(state, 3);
  state = m7.nextState;
  assert.equal(m7.appliedMultiplier, COMBO_MAX_MULTIPLIER);
  assert.equal(state.count, 7);
  assert.equal(state.multiplier, COMBO_MAX_MULTIPLIER);
  assert.equal(state.remainingMs, 4000);
  assert.equal(getComboDisplayText(state), 'COMBO x6');
  assert.ok(state.bumpNonce > prevBump);
});

test('advancing past 4 seconds expires combo back to x1', () => {
  let state = applyComboMatch(createInitialComboState(), 3).nextState;
  state = advanceComboRemaining(state, 2500);
  assert.equal(isComboOverlayVisible(state), true);
  assert.equal(state.remainingMs, 1500);

  state = applyComboMatch(state, 3).nextState;
  assert.equal(state.multiplier, 2);
  assert.equal(state.remainingMs, 4000);

  const expired = advanceComboRemaining(state, COMBO_DURATION_MS);
  assert.equal(expired.count, 0);
  assert.equal(expired.multiplier, 1);
  assert.equal(expired.remainingMs, 0);
  assert.equal(isComboOverlayVisible(expired), false);
  assert.equal(isComboBarVisible(expired), false);

  const explicitExpired = expireComboState(state);
  assert.equal(explicitExpired.multiplier, 1);
  assert.equal(explicitExpired.count, 0);
});

test('getComboMultiplierForCount and getComboThemeColors cover all multipliers', () => {
  assert.equal(getComboMultiplierForCount(0), 1);
  assert.equal(getComboMultiplierForCount(1), 1);
  assert.equal(getComboMultiplierForCount(2), 2);
  assert.equal(getComboMultiplierForCount(5), 5);
  assert.equal(getComboMultiplierForCount(6), 6);
  assert.equal(getComboMultiplierForCount(12), 6);

  for (const mult of [1, 2, 3, 4, 5, 6]) {
    const colors = getComboThemeColors(mult);
    assert.ok(colors.text.startsWith('#'));
    assert.ok(colors.barStart.startsWith('#'));
    assert.ok(colors.particles.length >= 4);
  }
});
