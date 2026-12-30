export interface LanguageVideoItem {
  id: string;
  sourceUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  isShort: boolean;
  labelEn: string;
  labelPl: string;
}

export interface ParsedYouTubeVideo {
  id: string;
  isShort: boolean;
}

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{6,20}$/;

export function parseYouTubeVideoId(rawUrl: string): ParsedYouTubeVideo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    const candidate = segments[0] ?? '';
    return YOUTUBE_ID_PATTERN.test(candidate) ? { id: candidate, isShort: false } : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (segments[0] === 'shorts' && segments[1] && YOUTUBE_ID_PATTERN.test(segments[1])) {
      return { id: segments[1], isShort: true };
    }
    if (segments[0] === 'embed' && segments[1] && YOUTUBE_ID_PATTERN.test(segments[1])) {
      return { id: segments[1], isShort: false };
    }
    const vParam = parsed.searchParams.get('v');
    if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
      return { id: vParam, isShort: false };
    }
  }

  return null;
}

export function buildLanguageVideoItem(
  sourceUrl: string,
  index: number
): LanguageVideoItem {
  const parsed = parseYouTubeVideoId(sourceUrl);
  if (!parsed) {
    throw new Error(`Invalid YouTube URL: ${sourceUrl}`);
  }
  const num = index + 1;
  return {
    id: parsed.id,
    sourceUrl,
    embedUrl: `https://www.youtube.com/embed/${parsed.id}?rel=0`,
    thumbnailUrl: `https://i.ytimg.com/vi/${parsed.id}/hqdefault.jpg`,
    isShort: parsed.isShort,
    labelEn: `Video ${num}`,
    labelPl: `Wideo ${num}`,
  };
}

const LANGUAGE_VIDEO_URLS = [
  'https://www.youtube.com/embed/da4lbjllLO0',
  'https://youtu.be/zRvLW3Drnn0',
  'https://youtu.be/7ap1kpagraQ',
  'https://youtube.com/shorts/DE8r2ydMnoY',
] as const;

export const LANGUAGE_SCREEN_VIDEOS: readonly LanguageVideoItem[] = LANGUAGE_VIDEO_URLS.map(
  (url, index) => buildLanguageVideoItem(url, index)
);

export function wrapVideoIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function stepVideoIndex(
  currentIndex: number,
  direction: 'prev' | 'next',
  total: number
): number {
  if (total <= 0) return 0;
  const delta = direction === 'next' ? 1 : -1;
  return wrapVideoIndex(currentIndex + delta, total);
}

export interface CarouselSlots {
  prevIndex: number;
  activeIndex: number;
  nextIndex: number;
}

export function getCarouselSlots(currentIndex: number, total: number): CarouselSlots {
  const activeIndex = wrapVideoIndex(currentIndex, total);
  return {
    prevIndex: stepVideoIndex(activeIndex, 'prev', total),
    activeIndex,
    nextIndex: stepVideoIndex(activeIndex, 'next', total),
  };
}
