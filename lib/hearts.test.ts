import test from 'node:test';
import assert from 'node:assert/strict';
import { BALL_COLORS } from '../constants';
import { HEART_PALETTES, getHeartPalette } from './hearts';

test('HEART_PALETTES defines distinct glossy palettes for all 6 ball colors', () => {
  assert.equal(Object.keys(HEART_PALETTES).length, 6);
  const baseColors = new Set<string>();
  for (const color of BALL_COLORS) {
    const palette = getHeartPalette(color);
    assert.equal(palette.color, color);
    assert.ok(palette.stroke.startsWith('#'));
    assert.notEqual(palette.highlight, palette.shadow);
    baseColors.add(palette.base);
  }
  assert.equal(baseColors.size, 6);
});
