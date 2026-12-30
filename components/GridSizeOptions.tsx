import React, { useId } from 'react';
import { GridSizeOption } from '../types';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import TitleLogo from './TitleLogo';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';

export interface GridSizeItem {
  size: GridSizeOption;
  label: string;
  description: string;
  cellPx: number;
}

interface GridSizeOptionsProps {
  language: 'en' | 'pl';
  items: readonly GridSizeItem[];
  selectedSize: GridSizeOption;
  activeMenuTheme: BackgroundTheme;
  pageTitle: string;
  backLabel: string;
  onSelectSize: (size: GridSizeOption) => void;
  onBack: () => void;
}

const GridSizeOptions: React.FC<GridSizeOptionsProps> = ({
  language,
  items,
  selectedSize,
  activeMenuTheme,
  pageTitle,
  backLabel,
  onSelectSize,
  onBack,
}) => {
  const uid = useId().replace(/:/g, '');
  const isPl = language === 'pl';
  const chrome = getLeaderboardChromePalette(activeMenuTheme);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full text-white px-4 py-4 sm:px-6 sm:py-5"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <div className="w-full max-w-[620px] flex flex-col items-center">
        <h1 className="mb-2 flex justify-center w-full" aria-label={pageTitle}>
          <TitleLogo
            theme={activeMenuTheme}
            variant="hero"
            titleText={isPl ? 'Rozmiar' : 'Grid &'}
            subtitleText={isPl ? 'Siatki i Kulek' : 'Ball Size'}
            ariaLabel={pageTitle}
            className="max-w-[300px] sm:max-w-[390px]"
          />
        </h1>

        <section aria-label={pageTitle} className="relative w-full">
          {/* Top ornamental rail matching LeaderboardTable, BackgroundPicker, MusicOptions, and BallStyleOptions */}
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
            className="relative z-10 backdrop-blur-md rounded-[22px] p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 overflow-hidden"
            style={{
              background: chrome.panelBg,
              border: `1px solid ${chrome.logo.rimColor}`,
              boxShadow: chrome.panelShadow,
            }}
          >
            {/* Subtle ambient halo mirroring TitleLogo */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[440px] h-[160px] rounded-full opacity-55"
              style={{
                background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {items.map(({ size, label, description, cellPx }) => {
              const isSelected = selectedSize === size;
              const tokens = getSculptedButtonTokens('secondary', activeMenuTheme, isSelected);

              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onSelectSize(size)}
                  aria-pressed={isSelected}
                  className="group relative z-10 overflow-hidden w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-xl text-left transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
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

                  {/* Left diamond + label + description */}
                  <div className="relative z-10 min-w-0 flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                        isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                      }`}
                      style={{ backgroundColor: tokens.accentLeft }}
                    />
                    <div className="min-w-0">
                      <span
                        className="block text-[15px] sm:text-base font-bold tracking-[0.01em] leading-snug"
                        style={{ color: isSelected ? chrome.scoreText.gold : chrome.nameText }}
                      >
                        {label}
                      </span>
                      <span
                        className="mt-0.5 block text-xs leading-snug"
                        style={{ color: chrome.nameText, opacity: 0.76 }}
                      >
                        {description}
                      </span>
                    </div>
                  </div>

                  {/* Right cell size readout / active status + flanking diamond */}
                  <div className="relative z-10 flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <span
                        className="block text-xs sm:text-[13px] font-bold tabular-nums tracking-[0.03em]"
                        style={{
                          color: isSelected ? chrome.scoreText.gold : chrome.standardRankText,
                          fontFamily: "'Share Tech Mono', monospace",
                        }}
                      >
                        {cellPx}px
                      </span>
                      {isSelected && (
                        <span
                          className="block text-[11px] font-bold tracking-[0.04em] leading-tight"
                          style={{ color: chrome.scoreText.gold }}
                        >
                          {isPl ? 'Aktywne' : 'Active'}
                        </span>
                      )}
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                        isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                      }`}
                      style={{ backgroundColor: tokens.accentRight }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom ornamental rail matching LeaderboardTable, BackgroundPicker, MusicOptions, and BallStyleOptions */}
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

export default GridSizeOptions;
