import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGameAreaScale,
  detectDeviceType,
  getDefaultGridSizeForDevice,
} from './device';

test('detectDeviceType identifies desktop computers and returns xlarge grid', () => {
  const macDesktop = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    userAgentDataMobile: false,
    maxTouchPoints: 0,
    hasCoarsePointer: false,
    hasHover: true,
    screenWidth: 1440,
    screenHeight: 900,
  });
  assert.equal(macDesktop, 'desktop');
  assert.equal(getDefaultGridSizeForDevice(macDesktop), 'xlarge');

  const touchLaptop = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    userAgentDataMobile: false,
    maxTouchPoints: 10,
    hasCoarsePointer: false,
    hasHover: true,
    screenWidth: 1920,
    screenHeight: 1080,
  });
  assert.equal(touchLaptop, 'desktop');
  assert.equal(getDefaultGridSizeForDevice(touchLaptop), 'xlarge');
});

test('detectDeviceType identifies smartphones and returns smartphone grid', () => {
  const iphone = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
    hasCoarsePointer: true,
    hasHover: false,
    screenWidth: 390,
    screenHeight: 844,
  });
  assert.equal(iphone, 'mobile');
  assert.equal(getDefaultGridSizeForDevice(iphone), 'smartphone');

  const androidPhone = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    userAgentDataMobile: true,
    maxTouchPoints: 5,
    hasCoarsePointer: true,
    hasHover: false,
    screenWidth: 412,
    screenHeight: 915,
  });
  assert.equal(androidPhone, 'mobile');
  assert.equal(getDefaultGridSizeForDevice(androidPhone), 'smartphone');

  const androidLandscape = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    userAgentDataMobile: true,
    screenWidth: 915,
    screenHeight: 412,
  });
  assert.equal(androidLandscape, 'mobile');
});

test('detectDeviceType falls back to mobile on phone-sized viewports and touch-only short screens', () => {
  const narrowViewport = detectDeviceType({
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    screenWidth: 390,
    screenHeight: 844,
  });
  assert.equal(narrowViewport, 'mobile');

  const touchLandscapeFallback = detectDeviceType({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
    hasCoarsePointer: true,
    hasHover: false,
    screenWidth: 844,
    screenHeight: 390,
  });
  assert.equal(touchLandscapeFallback, 'mobile');

  const emptySignals = detectDeviceType({});
  assert.equal(emptySignals, 'desktop');
});

test('computeGameAreaScale fits xlarge board on desktop and smartphone board on mobile', () => {
  const desktopLarge = computeGameAreaScale({
    viewportWidth: 1920,
    viewportHeight: 1120,
    targetWidth: 646,
    targetHeight: 856,
  });
  assert.equal(desktopLarge, 1);

  const laptop = computeGameAreaScale({
    viewportWidth: 1440,
    viewportHeight: 900,
    targetWidth: 646,
    targetHeight: 856,
  });
  assert.ok(laptop < 1 && laptop > 0.75, `expected scale between 0.75 and 1, got ${laptop}`);
  assert.ok(856 * laptop <= 900 - 220);

  const mobile = computeGameAreaScale({
    viewportWidth: 390,
    viewportHeight: 844,
    targetWidth: 376,
    targetHeight: 496,
  });
  assert.ok(mobile < 1 && mobile > 0.9, `expected scale close to 1, got ${mobile}`);
  assert.ok(376 * mobile <= 390 - 16);
});
