import test from 'node:test';
import assert from 'node:assert/strict';
import { BUY_ME_A_COFFEE_URL, getBuyMeACoffeeCopy } from './support';

test('BUY_ME_A_COFFEE_URL points to the exact user profile', () => {
  assert.equal(BUY_ME_A_COFFEE_URL, 'https://buymeacoffee.com/maxns1980');
});

test('getBuyMeACoffeeCopy returns bilingual fallback before selection and localized labels after', () => {
  const pre = getBuyMeACoffeeCopy('en', false);
  assert.ok(pre.ariaLabel.includes('Postaw mi kawę'));
  assert.ok(pre.ariaLabel.includes('Buy me a coffee'));

  const pl = getBuyMeACoffeeCopy('pl', true);
  assert.equal(pl.shortLabel, 'Postaw kawę');

  const en = getBuyMeACoffeeCopy('en', true);
  assert.equal(en.shortLabel, 'Buy me a coffee');
});
