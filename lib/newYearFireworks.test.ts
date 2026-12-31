import test from 'node:test';
import assert from 'node:assert/strict';
import { isNewYearFireworksDate, msUntilNextLocalMidnight } from './newYearFireworks';

test('isNewYearFireworksDate returns true strictly from Dec 31, 2026 through Jan 5, 2027 in local time', () => {
  assert.equal(isNewYearFireworksDate(new Date(2026, 11, 30, 23, 59, 59)), false);
  assert.equal(isNewYearFireworksDate(new Date(2026, 11, 31, 0, 0, 0)), true);
  assert.equal(isNewYearFireworksDate(new Date(2026, 11, 31, 23, 59, 59)), true);
  assert.equal(isNewYearFireworksDate(new Date(2027, 0, 1, 0, 0, 0)), true);
  assert.equal(isNewYearFireworksDate(new Date(2027, 0, 3, 15, 30, 0)), true);
  assert.equal(isNewYearFireworksDate(new Date(2027, 0, 5, 23, 59, 59)), true);
  assert.equal(isNewYearFireworksDate(new Date(2027, 0, 6, 0, 0, 0)), false);
  assert.equal(isNewYearFireworksDate(new Date(2027, 11, 31, 12, 0, 0)), false);
});

test('msUntilNextLocalMidnight computes positive rollover delay accurately', () => {
  const beforeMidnight = new Date(2027, 0, 5, 23, 59, 0, 0);
  const delta = msUntilNextLocalMidnight(beforeMidnight);
  assert.equal(delta, 60_250);

  const noon = new Date(2026, 11, 31, 12, 0, 0, 0);
  const halfDay = msUntilNextLocalMidnight(noon);
  assert.equal(halfDay, 12 * 3600 * 1000 + 250);
});
