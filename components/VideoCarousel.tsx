import React, { useCallback, useRef, useState } from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import {
  LANGUAGE_SCREEN_VIDEOS,
  LanguageVideoItem,
  getCarouselSlots,
  stepVideoIndex,
} from '../lib/videos';

interface VideoCarouselProps {
  theme: BackgroundTheme | null;
  videos?: readonly LanguageVideoItem[];
}

interface SidePreviewCardProps {
  video: LanguageVideoItem;
  side: 'left' | 'right';
  rimColor: string;
  accentColor: string;
  onSelect: () => void;
}

const SidePreviewCard: React.FC<SidePreviewCardProps> = ({
  video,
  side,
  rimColor,
  accentColor,
  onSelect,
}) => {
  const [thumbFailed, setThumbFailed] = useState(false);
  const isLeft = side === 'left';
  const ariaText = isLeft
    ? `Previous video: ${video.labelEn} / Poprzednie wideo: ${video.labelPl}`
    : `Next video: ${video.labelEn} / Następne wideo: ${video.labelPl}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={ariaText}
      data-testid={`video-preview-${side}`}
      className={`group relative shrink-0 w-[86px] sm:w-[115px] md:w-[148px] lg:w-[215px] aspect-video rounded-xl overflow-hidden cursor-pointer transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 ${
        isLeft
          ? 'origin-right hover:translate-x-1'
          : 'origin-left hover:-translate-x-1'
      }`}
      style={{
        border: '1px solid rgba(255, 255, 255, 0.10)',
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(30, 41, 59, 0.85))',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
      }}
    >
      {/* Thumbnail or resilient fallback */}
      {!thumbFailed ? (
        <img
          src={video.thumbnailUrl}
          alt={video.labelEn}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setThumbFailed(true)}
          className="w-full h-full object-cover scale-105 blur-[3px] brightness-[0.65] saturate-[0.82] transition-all duration-200 group-hover:blur-[1px] group-hover:brightness-[0.88] group-hover:scale-100"
        />
      ) : (
        <div
          aria-hidden="true"
          className="w-full h-full flex flex-col items-center justify-center gap-1 blur-[1px] opacity-80 group-hover:opacity-100 transition-opacity"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${accentColor}33 0%, rgba(10, 15, 30, 0.95) 75%)`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 text-white/75"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8 5.5v13l11-6.5-11-6.5z" />
          </svg>
          <span className="text-[11px] font-medium text-slate-200/80 tracking-wide">
            {video.labelEn}
          </span>
        </div>
      )}

      {/* Soft vignette and directional fog */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 group-hover:opacity-65"
        style={{
          background: isLeft
            ? 'linear-gradient(90deg, rgba(4, 7, 16, 0.94) 0%, rgba(4, 7, 16, 0.52) 55%, rgba(4, 7, 16, 0.18) 100%), radial-gradient(ellipse at center, transparent 25%, rgba(3, 6, 14, 0.78) 100%)'
            : 'linear-gradient(270deg, rgba(4, 7, 16, 0.94) 0%, rgba(4, 7, 16, 0.52) 55%, rgba(4, 7, 16, 0.18) 100%), radial-gradient(ellipse at center, transparent 25%, rgba(3, 6, 14, 0.78) 100%)',
        }}
      />

      {/* Subtle hover play glyph on desktop side cards */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-95 transition-opacity duration-200"
      >
        <span className="w-9 h-9 rounded-full bg-black/60 border border-white/25 backdrop-blur-sm flex items-center justify-center text-white shadow-lg">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current ml-0.5">
            <path d="M8 5.5v13l11-6.5-11-6.5z" />
          </svg>
        </span>
      </span>
    </button>
  );
};

const VideoCarousel: React.FC<VideoCarouselProps> = ({
  theme,
  videos = LANGUAGE_SCREEN_VIDEOS,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'prev' | 'next' | null>(null);
  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const chrome = getLeaderboardChromePalette(theme);

  const total = videos.length;
  const { prevIndex, activeIndex: safeActiveIndex, nextIndex } = getCarouselSlots(
    activeIndex,
    total
  );

  const goPrev = useCallback(() => {
    setSlideDirection('prev');
    setActiveIndex((prev) => stepVideoIndex(prev, 'prev', total));
  }, [total]);

  const goNext = useCallback(() => {
    setSlideDirection('next');
    setActiveIndex((prev) => stepVideoIndex(prev, 'next', total));
  }, [total]);

  const goToIndex = useCallback(
    (targetIndex: number) => {
      if (targetIndex === safeActiveIndex) return;
      const forwardDist = (targetIndex - safeActiveIndex + total) % total;
      const backwardDist = (safeActiveIndex - targetIndex + total) % total;
      setSlideDirection(forwardDist <= backwardDist ? 'next' : 'prev');
      setActiveIndex(targetIndex);
    },
    [safeActiveIndex, total]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null || pointerStartYRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    const dy = e.clientY - pointerStartYRef.current;
    pointerStartXRef.current = null;
    pointerStartYRef.current = null;

    if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  if (total === 0) return null;

  const prevVideo = videos[prevIndex];
  const activeVideo = videos[safeActiveIndex];
  const nextVideo = videos[nextIndex];

  const centerAnimClass =
    slideDirection === 'next'
      ? 'animate-carouselSlideFromRight motion-reduce:animate-none'
      : slideDirection === 'prev'
        ? 'animate-carouselSlideFromLeft motion-reduce:animate-none'
        : '';

  return (
    <section
      aria-label="Video showcase / Galeria wideo"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      data-testid="language-video-carousel"
      data-active-video-id={activeVideo.id}
      data-active-index={safeActiveIndex}
      className="mt-8 sm:mt-10 mb-4 w-full max-w-[980px] sm:px-4 flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 rounded-2xl touch-pan-y select-none"
    >
      {/* Carousel Stage */}
      <div className="relative w-full flex items-center justify-center gap-2 sm:gap-3 lg:gap-4 overflow-hidden py-2">
        {/* Desktop/Tablet Previous arrow button */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous video / Poprzednie wideo"
          data-testid="video-carousel-prev"
          className="hidden sm:flex shrink-0 z-20 w-11 h-11 rounded-full items-center justify-center text-white backdrop-blur-md transition-all duration-150 hover:scale-105 hover:brightness-125 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.rimColor}`,
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
          </svg>
        </button>

        {/* Left blurred & vignetted preview */}
        {total > 1 && (
          <SidePreviewCard
            key={`prev-${prevVideo.id}`}
            video={prevVideo}
            side="left"
            rimColor={chrome.logo.rimColor}
            accentColor={chrome.logo.accentStart}
            onSelect={goPrev}
          />
        )}

        {/* Center active video */}
        <div
          key={`active-${activeVideo.id}`}
          data-testid="video-active-frame"
          className={`relative z-10 shrink-0 w-[228px] sm:w-[290px] md:w-[340px] lg:w-[380px] aspect-video rounded-xl overflow-hidden bg-slate-950 ${centerAnimClass}`}
          style={{
            border: `1px solid ${chrome.logo.rimColor}`,
            boxShadow: `0 18px 42px rgba(0, 0, 0, 0.72), 0 0 28px ${chrome.logo.haloColor}`,
          }}
        >
          <iframe
            src={activeVideo.embedUrl}
            title={`YouTube ${activeVideo.labelEn}`}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="block w-full h-full"
          />
        </div>

        {/* Right blurred & vignetted preview */}
        {total > 1 && (
          <SidePreviewCard
            key={`next-${nextVideo.id}`}
            video={nextVideo}
            side="right"
            rimColor={chrome.logo.rimColor}
            accentColor={chrome.logo.accentEnd}
            onSelect={goNext}
          />
        )}

        {/* Desktop/Tablet Next arrow button */}
        <button
          type="button"
          onClick={goNext}
          aria-label="Next video / Następne wideo"
          data-testid="video-carousel-next"
          className="hidden sm:flex shrink-0 z-20 w-11 h-11 rounded-full items-center justify-center text-white backdrop-blur-md transition-all duration-150 hover:scale-105 hover:brightness-125 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.rimColor}`,
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12z" />
          </svg>
        </button>
      </div>

      {/* Pagination strip + mobile prev/next buttons */}
      <div className="mt-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous video mobile / Poprzednie wideo"
          data-testid="video-carousel-prev-mobile"
          className="sm:hidden w-10 h-10 rounded-full flex items-center justify-center text-white backdrop-blur-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.rimColor}`,
          }}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
            <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
          </svg>
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Select video / Wybierz wideo">
          {videos.map((video, idx) => {
            const isActive = idx === safeActiveIndex;
            return (
              <button
                key={video.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${video.labelEn} / ${video.labelPl}`}
                onClick={() => goToIndex(idx)}
                className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 ${
                  isActive ? 'w-7' : 'w-2.5 bg-white/30 hover:bg-white/55'
                }`}
                style={
                  isActive
                    ? {
                        background: `linear-gradient(90deg, ${chrome.logo.accentStart}, ${chrome.logo.accentMid}, ${chrome.logo.accentEnd})`,
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
        <span
          className="text-xs text-slate-300/85 tabular-nums tracking-wider"
          style={{ fontFamily: "'Share Tech Mono', monospace" }}
        >
          {safeActiveIndex + 1}/{total}
        </span>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next video mobile / Następne wideo"
          data-testid="video-carousel-next-mobile"
          className="sm:hidden w-10 h-10 rounded-full flex items-center justify-center text-white backdrop-blur-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.rimColor}`,
          }}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
            <path d="M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12z" />
          </svg>
        </button>
      </div>
    </section>
  );
};

export default VideoCarousel;
