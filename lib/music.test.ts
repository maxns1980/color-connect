import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_TRACKS,
  pickRandomMusicTrack,
  resolvePlaybackMusicPath,
} from './music';

test('MUSIC_TRACKS contains all 10 built-in tracks with unique paths', () => {
  assert.equal(MUSIC_TRACKS.length, 10);
  const paths = new Set(MUSIC_TRACKS.map((t) => t.path));
  assert.equal(paths.size, 10);
});

test('pickRandomMusicTrack selects evenly across all tracks and clamps edge random values', () => {
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => 0).path, '/sounds/music-track-1.mp3');
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => 0.45).path, '/sounds/music-track-5.mp3');
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => 0.9999).path, '/sounds/music-track-10.mp3');
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => 1).path, '/sounds/music-track-10.mp3');
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => -0.5).path, '/sounds/music-track-1.mp3');
  assert.equal(pickRandomMusicTrack(MUSIC_TRACKS, () => Number.NaN).path, '/sounds/music-track-1.mp3');
});

test('resolvePlaybackMusicPath preserves selected random track in menus and overrides only for themed styles in active play', () => {
  assert.equal(
    resolvePlaybackMusicPath({
      selectedTrackPath: '/sounds/music-track-7.mp3',
      gameStarted: false,
      isGameOver: false,
      ballStyle: 'nintendo_png',
    }),
    '/sounds/music-track-7.mp3'
  );

  assert.equal(
    resolvePlaybackMusicPath({
      selectedTrackPath: '/sounds/music-track-7.mp3',
      gameStarted: true,
      isGameOver: false,
      ballStyle: 'default',
    }),
    '/sounds/music-track-7.mp3'
  );

  assert.equal(
    resolvePlaybackMusicPath({
      selectedTrackPath: '/sounds/music-track-7.mp3',
      gameStarted: true,
      isGameOver: false,
      ballStyle: 'nintendo_png',
    }),
    '/sounds/nintendo.mp3'
  );

  assert.equal(
    resolvePlaybackMusicPath({
      selectedTrackPath: '/sounds/music-track-7.mp3',
      gameStarted: true,
      isGameOver: true,
      ballStyle: 'polityk_png',
    }),
    '/sounds/music-track-7.mp3'
  );
});
