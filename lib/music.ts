import { BallStyle } from '../types';

export interface MusicTrackDefinition {
  path: string;
  nameKey:
    | 'music_track_1_name'
    | 'music_track_2_name'
    | 'music_track_3_name'
    | 'music_track_4_name'
    | 'music_track_5_name'
    | 'music_track_6_name'
    | 'music_track_7_name'
    | 'music_track_8_name'
    | 'music_track_9_name'
    | 'music_track_10_name';
}

export const MUSIC_TRACKS: readonly MusicTrackDefinition[] = [
  { path: '/sounds/music-track-1.mp3', nameKey: 'music_track_1_name' },
  { path: '/sounds/music-track-2.mp3', nameKey: 'music_track_2_name' },
  { path: '/sounds/music-track-3.mp3', nameKey: 'music_track_3_name' },
  { path: '/sounds/music-track-4.mp3', nameKey: 'music_track_4_name' },
  { path: '/sounds/music-track-5.mp3', nameKey: 'music_track_5_name' },
  { path: '/sounds/music-track-6.mp3', nameKey: 'music_track_6_name' },
  { path: '/sounds/music-track-7.mp3', nameKey: 'music_track_7_name' },
  { path: '/sounds/music-track-8.mp3', nameKey: 'music_track_8_name' },
  { path: '/sounds/music-track-9.mp3', nameKey: 'music_track_9_name' },
  { path: '/sounds/music-track-10.mp3', nameKey: 'music_track_10_name' },
] as const;

export function pickRandomMusicTrack(
  tracks: readonly MusicTrackDefinition[] = MUSIC_TRACKS,
  randomFn: () => number = Math.random
): MusicTrackDefinition {
  if (tracks.length === 0) {
    throw new Error('MUSIC_TRACKS cannot be empty');
  }
  const raw = randomFn();
  const normalized = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
  const idx = Math.floor(normalized * tracks.length);
  return tracks[idx] ?? tracks[0];
}

export interface ResolvePlaybackMusicOptions {
  selectedTrackPath: string;
  gameStarted: boolean;
  isGameOver: boolean;
  ballStyle: BallStyle;
}

export function resolvePlaybackMusicPath({
  selectedTrackPath,
  gameStarted,
  isGameOver,
  ballStyle,
}: ResolvePlaybackMusicOptions): string {
  if (gameStarted && !isGameOver) {
    if (ballStyle === 'nintendo_png') {
      return '/sounds/nintendo.mp3';
    }
    if (ballStyle === 'polityk_png') {
      return '/sounds/polityk.mp3';
    }
    if (ballStyle === 'flag2_png') {
      return '/sounds/flag2-music.mp3';
    }
  }
  return selectedTrackPath;
}
