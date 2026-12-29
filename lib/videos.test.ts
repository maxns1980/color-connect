import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGUAGE_SCREEN_VIDEOS,
  getCarouselSlots,
  parseYouTubeVideoId,
  stepVideoIndex,
  wrapVideoIndex,
} from './videos';

test('parseYouTubeVideoId parses standard, short youtu.be, embed, and shorts URLs', () => {
  assert.deepEqual(parseYouTubeVideoId('https://www.youtube.com/embed/da4lbjllLO0'), {
    id: 'da4lbjllLO0',
    isShort: false,
  });
  assert.deepEqual(parseYouTubeVideoId('https://youtu.be/zRvLW3Drnn0'), {
    id: 'zRvLW3Drnn0',
    isShort: false,
  });
  assert.deepEqual(parseYouTubeVideoId('https://youtu.be/7ap1kpagraQ'), {
    id: '7ap1kpagraQ',
    isShort: false,
  });
  assert.deepEqual(parseYouTubeVideoId('https://youtube.com/shorts/DE8r2ydMnoY'), {
    id: 'DE8r2ydMnoY',
    isShort: true,
  });
  assert.deepEqual(parseYouTubeVideoId('https://www.youtube.com/watch?v=zRvLW3Drnn0&t=10s'), {
    id: 'zRvLW3Drnn0',
    isShort: false,
  });
  assert.equal(parseYouTubeVideoId('https://example.com/video'), null);
  assert.equal(parseYouTubeVideoId(''), null);
});

test('LANGUAGE_SCREEN_VIDEOS includes the original video plus all 3 requested videos', () => {
  assert.equal(LANGUAGE_SCREEN_VIDEOS.length, 4);
  assert.deepEqual(
    LANGUAGE_SCREEN_VIDEOS.map((v) => v.id),
    ['da4lbjllLO0', 'zRvLW3Drnn0', '7ap1kpagraQ', 'DE8r2ydMnoY']
  );
  assert.equal(LANGUAGE_SCREEN_VIDEOS[3].isShort, true);
  assert.equal(LANGUAGE_SCREEN_VIDEOS[1].embedUrl, 'https://www.youtube.com/embed/zRvLW3Drnn0?rel=0');
});

test('wrapVideoIndex and stepVideoIndex wrap circularly in both directions', () => {
  assert.equal(wrapVideoIndex(-1, 4), 3);
  assert.equal(wrapVideoIndex(4, 4), 0);
  assert.equal(stepVideoIndex(0, 'prev', 4), 3);
  assert.equal(stepVideoIndex(3, 'next', 4), 0);
  assert.equal(stepVideoIndex(1, 'next', 4), 2);
  assert.equal(stepVideoIndex(1, 'prev', 4), 0);
});

test('getCarouselSlots returns adjacent left and right indices with wrap-around', () => {
  assert.deepEqual(getCarouselSlots(0, 4), { prevIndex: 3, activeIndex: 0, nextIndex: 1 });
  assert.deepEqual(getCarouselSlots(2, 4), { prevIndex: 1, activeIndex: 2, nextIndex: 3 });
  assert.deepEqual(getCarouselSlots(3, 4), { prevIndex: 2, activeIndex: 3, nextIndex: 0 });
});
