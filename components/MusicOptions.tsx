import React, { useId } from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import TitleLogo from './TitleLogo';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';

export interface MusicTrackItem {
  path: string;
  label: string;
}

interface MusicOptionsProps {
  language: 'en' | 'pl';
  tracks: readonly MusicTrackItem[];
  currentMusicPath: string;
  musicVolume: number;
  activeMenuTheme: BackgroundTheme;
  pageTitle: string;
  volumeLabel: string;
  volumeAriaLabel: string;
  backLabel: string;
  onSelectTrack: (path: string) => void;
  onVolumeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBack: () => void;
}

const MusicOptions: React.FC<MusicOptionsProps> = ({
  language,
  tracks,
  currentMusicPath,
  musicVolume,
  activeMenuTheme,
  pageTitle,
  volumeLabel,
  volumeAriaLabel,
  backLabel,
  onSelectTrack,
  onVolumeChange,
  onBack,
}) => {
  const uid = useId().replace(/:/g, '');
  const sliderId = `${uid}-volume`;
  const isPl = language === 'pl';
  const chrome = getLeaderboardChromePalette(activeMenuTheme);
  const volumePercent = Math.round(Math.min(1, Math.max(0, musicVolume)) * 100);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full text-white px-4 py-4 sm:px-6 sm:py-5"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <div className="w-full max-w-[660px] flex flex-col items-center">
        <h1 className="mb-2 flex justify-center w-full" aria-label={pageTitle}>
          <TitleLogo
            theme={activeMenuTheme}
            variant="hero"
            titleText={isPl ? 'Opcje' : 'Music'}
            subtitleText={isPl ? 'Muzyki' : 'Options'}
            ariaLabel={pageTitle}
            className="max-w-[300px] sm:max-w-[375px]"
          />
        </h1>

        <section aria-label={pageTitle} className="relative w-full">
          {/* Top ornamental rail matching LeaderboardTable & BackgroundPicker */}
          <div className="relative z-20 -mb-2 px-6 sm:px-12">
            <CrestRail
              uid={uid}
              position="top"
              accentStart={chrome.logo.accentStart}
              accentMid={chrome.logo.accentMid}
              accentEnd={chrome.logo.accentEnd}
              strokeDark={chrome.logo.strokeDark}
            />
          </div>

          {/* Main obsidian sculpted frame */}
          <div
            className="relative z-10 backdrop-blur-md rounded-[22px] p-3.5 sm:p-5 space-y-4 overflow-hidden"
            style={{
              background: chrome.panelBg,
              border: `1px solid ${chrome.logo.rimColor}`,
              boxShadow: chrome.panelShadow,
            }}
          >
            {/* Subtle ambient halo mirroring TitleLogo */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[160px] rounded-full opacity-55"
              style={{
                background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {/* Balanced 2x5 sculpted track buttons */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tracks.map((track, idx) => {
                const isSelected = currentMusicPath === track.path;
                const tokens = getSculptedButtonTokens('secondary', activeMenuTheme, isSelected);
                const trackNum = String(idx + 1).padStart(2, '0');

                return (
                  <button
                    key={track.path}
                    type="button"
                    onClick={() => onSelectTrack(track.path)}
                    aria-pressed={isSelected}
                    className="group relative overflow-hidden w-full min-h-[46px] flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-left transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
                    style={{
                      background: isSelected ? chrome.podiumRowBg.gold : tokens.background,
                      border: `1px solid ${isSelected ? chrome.podiumBorder.gold : tokens.borderColor}`,
                      boxShadow: tokens.boxShadow,
                    }}
                  >
                    {/* Top specular glass bevel */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-[42%] rounded-b-full opacity-60 transition-opacity duration-150 group-hover:opacity-85"
                      style={{
                        background: `linear-gradient(180deg, ${tokens.topSheen} 0%, transparent 100%)`,
                      }}
                    />

                    {/* Bottom ornamental filament line */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-5 bottom-0 h-px transition-opacity duration-150 ${
                        isSelected ? 'opacity-90' : 'opacity-50 group-hover:opacity-85'
                      }`}
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${tokens.accentLeft} 25%, ${tokens.accentMid} 50%, ${tokens.accentRight} 75%, transparent 100%)`,
                      }}
                    />

                    {/* Track number + flanking diamond + track name */}
                    <span className="relative z-10 min-w-0 flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                          isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                        }`}
                        style={{ backgroundColor: tokens.accentLeft }}
                      />
                      <span
                        className="text-xs font-bold tabular-nums shrink-0 tracking-[0.04em]"
                        style={{
                          color: isSelected ? chrome.scoreText.gold : chrome.standardRankText,
                          fontFamily: "'Share Tech Mono', monospace",
                        }}
                      >
                        {trackNum}
                      </span>
                      <span
                        className="text-sm sm:text-[15px] font-bold tracking-[0.01em] truncate"
                        style={{ color: isSelected ? chrome.scoreText.gold : chrome.nameText }}
                      >
                        {track.label}
                      </span>
                    </span>

                    {/* Right status cue + flanking diamond */}
                    <span className="relative z-10 flex items-center gap-2 shrink-0">
                      {isSelected && (
                        <span
                          className="text-[11px] font-bold tracking-[0.04em] whitespace-nowrap"
                          style={{ color: chrome.scoreText.gold }}
                        >
                          {isPl ? 'Aktywne' : 'Active'}
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                          isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                        }`}
                        style={{ backgroundColor: tokens.accentRight }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Hairline ornamental divider */}
            <div
              className="relative z-10 h-px w-full opacity-75"
              style={{ background: chrome.dividerGradient }}
              aria-hidden="true"
            />

            {/* Sculpted volume bar */}
            <div className="relative z-10 px-1 pt-0.5">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor={sliderId}
                  className="text-xs sm:text-sm font-bold tracking-[0.08em] uppercase"
                  style={{ color: chrome.headerText }}
                >
                  {volumeLabel}
                </label>
                <span
                  className="text-sm font-bold tabular-nums tracking-[0.02em]"
                  style={{ color: chrome.scoreText.gold }}
                >
                  {volumePercent}%
                </span>
              </div>

              <div className="relative h-7 flex items-center rounded-full focus-within:ring-2 focus-within:ring-amber-300/80">
                {/* Recessed obsidian track */}
                <div
                  className="w-full h-2.5 rounded-full overflow-hidden relative"
                  style={{
                    background: `rgba(5, 8, 18, 0.72)`,
                    border: `1px solid ${chrome.logo.rimColor}`,
                    boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.75)',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${volumePercent}%`,
                      background: `linear-gradient(90deg, ${chrome.logo.accentStart} 0%, ${chrome.logo.accentMid} 65%, ${chrome.scoreText.gold} 100%)`,
                    }}
                  />
                </div>

                {/* Glossy sculpted orb thumb */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full"
                  style={{
                    left: `${volumePercent}%`,
                    background: 'radial-gradient(circle at 34% 30%, #FEF9C3 0%, #F4CA73 52%, #A16207 100%)',
                    border: `2px solid ${chrome.logo.strokeDark}`,
                    boxShadow: `0 2px 8px rgba(0, 0, 0, 0.65), 0 0 10px ${chrome.logo.haloColor}`,
                  }}
                />

                {/* Native range input for full keyboard/touch/screen-reader support */}
                <input
                  id={sliderId}
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={musicVolume}
                  onChange={onVolumeChange}
                  aria-label={volumeAriaLabel}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                />
              </div>
            </div>
          </div>

          {/* Bottom ornamental rail matching LeaderboardTable & BackgroundPicker */}
          <div className="relative z-20 -mt-2 px-8 sm:px-14">
            <CrestRail
              uid={uid}
              position="bottom"
              accentStart={chrome.logo.accentStart}
              accentMid={chrome.logo.accentMid}
              accentEnd={chrome.logo.accentEnd}
              strokeDark={chrome.logo.strokeDark}
            />
          </div>
        </section>

        <SculptedButton
          variant="back"
          theme={activeMenuTheme}
          size="md"
          onClick={onBack}
          className="mt-4 sm:mt-5 whitespace-nowrap"
        >
          {backLabel}
        </SculptedButton>
      </div>
    </div>
  );
};

export default MusicOptions;
