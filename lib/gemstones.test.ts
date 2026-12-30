import test from 'node:test';
import assert from 'node:assert/strict';
import { BALL_COLORS } from '../constants';
import { GEMSTONE_PALETTES, getGemstonePalette } from './gemstones';

test('GEMSTONE_PALETTES defines distinct palettes for all 6 ball colors', () => {
  assert.equal(Object.keys(GEMSTONE_PALETTES).length, 6);
  const tableColors = new Set<string>();
  for (const color of BALL_COLORS) {
    const palette = getGemstonePalette(color);
    assert.equal(palette.color, color);
    assert.ok(palette.stroke.startsWith('#'));
    assert.ok(palette.table.startsWith('#'));
    assert.notEqual(palette.crownLeft, palette.pavilionRight);
    tableColors.add(palette.table);
  }
  assert.equal(tableColors.size, 6);
});
