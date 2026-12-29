import React, { useId } from 'react';
import { BallStyle } from '../types';
import { BALL_COLORS } from '../constants';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import BallCell from './BallCell';
import TitleLogo from './TitleLogo';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';

export interface BallStyleItem {
  style: BallStyle;
  label: string;
}

interface BallStyleOptionsProps {
  language: 'en' | 'pl';
  mode: 'standard' | 'custom';
  items: readonly BallStyleItem[];
  selectedStyle: BallStyle;
  activeMenuTheme: BackgroundTheme;
  pageTitle: string;
  backLabel: string;
  onSelectStyle: (style: BallStyle) => void;
  onBack: () => void;
}

const NOOP = () => {};

const BallStyleOptions: React.FC<BallStyleOptionsProps> = ({
  language,
  mode,
  items,
  selectedStyle,
  activeMenuTheme,
  pageTitle,
  backLabel,
  onSelectStyle,
  onBack,
}) => {
  const uid = useId().replace(/:/g, '');
  const isPl = language === 'pl';
  const chrome = getLeaderboardChromePalette(activeMenuTheme);

  const heroTitle =
    mode === 'standard'
      ? isPl ? 'Style' : 'Ball'
      : isPl ? 'Niestandardowe' : 'Custom';
  const heroSubtitle =
    mode === 'standard'
      ? isPl ? 'Kulek' : 'Styles'
      : isPl ? 'Style' : 'Styles';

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
            titleText={heroTitle}
            subtitleText={heroSubtitle}
            ariaLabel={pageTitle}
            className="max-w-[300px] sm:max-w-[390px]"
          />
        </h1>

        <section aria-label={pageTitle} className="relative w-full">
          {/* Top ornamental rail matching LeaderboardTable, BackgroundPicker, and MusicOptions */}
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

            {items.map(({ style, label }) => {
              const isSelected = selectedStyle === style;
              const tokens = getSculptedButtonTokens('secondary', activeMenuTheme, isSelected);

              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => onSelectStyle(style)}
                  aria-pressed={isSelected}
                  className="group relative z-10 overflow-hidden w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 px-3.5 sm:px-4 py-3 rounded-xl text-left transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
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

                  {/* Label row with flanking diamond */}
                  <div className="relative z-10 min-w-0 w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2.5">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                          isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                        }`}
                        style={{ backgroundColor: tokens.accentLeft }}
                      />
                      <div className="min-w-0">
                        <span
                          className="block text-sm sm:text-[15px] font-bold tracking-[0.01em] truncate"
                          style={{ color: isSelected ? chrome.scoreText.gold : chrome.nameText }}
                        >
                          {label}
                        </span>
                        {isSelected && (
                          <span
                            className="hidden sm:block text-[11px] font-bold tracking-[0.04em] leading-tight"
                            style={{ color: chrome.scoreText.gold, opacity: 0.9 }}
                          >
                            {isPl ? 'Aktywne' : 'Active'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mobile-only right active label + diamond */}
                    <span className="flex sm:hidden items-center gap-2 shrink-0">
                      {isSelected && (
                        <span
                          className="text-[11px] font-bold tracking-[0.04em]"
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
                  </div>

                  {/* Preview balls + desktop right flanking diamond */}
                  <div className="relative z-10 flex items-center justify-center sm:justify-end gap-3 shrink-0">
                    <div
                      className="flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-lg"
                      style={{
                        background: 'rgba(5, 8, 18, 0.36)',
                        border: '1px solid rgba(255, 253, 246, 0.06)',
                      }}
                    >
                      {BALL_COLORS.map((c) => (
                        <BallCell
                          key={c}
                          ball={{ id: c, color: c }}
                          rowIndex={0}
                          isSelected={false}
                          isDissolving={false}
                          isFalling={false}
                          onMouseDown={NOOP}
                          onMouseEnter={NOOP}
                          ballStyle={style}
                          isPreview={true}
                        />
                      ))}
                    </div>
                    <span
                      aria-hidden="true"
                      className={`hidden sm:block w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                        isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                      }`}
                      style={{ backgroundColor: tokens.accentRight }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom ornamental rail matching LeaderboardTable, BackgroundPicker, and MusicOptions */}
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

export default BallStyleOptions;
