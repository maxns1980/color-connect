import React, { useId } from 'react';
import { BallStyle } from '../types';
import { BALL_COLORS } from '../constants';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import {
  BallStyleConditionProgress,
  SkullUnlockConditionsState,
  UnlockableBallStyleId,
  findUnlockableBallStyleMeta,
  getSkullConditionChecklist,
  isBallStyleUnlocked,
} from '../lib/ballStyleUnlocks';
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
  unlockedBallStyleIds?: readonly UnlockableBallStyleId[];
  skullConditions?: SkullUnlockConditionsState;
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
  unlockedBallStyleIds = [],
  skullConditions = { dailyStreak7Met: false, score25000Met: false },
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

  const skullChecklist: BallStyleConditionProgress[] = getSkullConditionChecklist(skullConditions);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full text-white px-4 py-4 sm:px-6 sm:py-5"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <div className="w-full max-w-[720px] flex flex-col items-center">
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

            <div className="relative z-10 max-h-[62vh] overflow-y-auto pr-0.5 space-y-2.5 sm:space-y-3" style={{ scrollbarWidth: 'thin', scrollbarColor: `${chrome.logo.rimColor} transparent` }}>
              {items.map(({ style, label }) => {
                const isLocked = !isBallStyleUnlocked(style, unlockedBallStyleIds);
                const isSelected = !isLocked && selectedStyle === style;
                const tokens = getSculptedButtonTokens('secondary', activeMenuTheme, isSelected);
                const meta = findUnlockableBallStyleMeta(style);
                const reqText = meta ? (isPl ? meta.reqLabelPl : meta.reqLabelEn) : null;
                const isSkull = style === 'skull_png';

                return (
                  <button
                    key={style}
                    type="button"
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    aria-pressed={isLocked ? undefined : isSelected}
                    data-style-id={style}
                    data-locked={isLocked ? 'true' : 'false'}
                    onClick={() => {
                      if (!isLocked) onSelectStyle(style);
                    }}
                    className={`group relative z-10 overflow-hidden w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 px-3.5 sm:px-4 py-3 rounded-xl text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 ${
                      isLocked
                        ? 'cursor-not-allowed opacity-90'
                        : 'hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                    }`}
                    style={{
                      background: isSelected ? chrome.podiumRowBg.gold : tokens.background,
                      border: `1px solid ${
                        isSelected
                          ? chrome.podiumBorder.gold
                          : isLocked
                            ? 'rgba(255, 253, 246, 0.14)'
                            : tokens.borderColor
                      }`,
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
                        isSelected
                          ? 'opacity-90'
                          : isLocked
                            ? 'opacity-20'
                            : 'opacity-50 group-hover:opacity-85'
                      }`}
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${tokens.accentLeft} 25%, ${tokens.accentMid} 50%, ${tokens.accentRight} 75%, transparent 100%)`,
                      }}
                    />

                    {/* Label row with flanking diamond & optional unlock status */}
                    <div className="relative z-10 min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex items-center justify-between sm:justify-start gap-2.5">
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rotate-45 shrink-0 transition-opacity duration-150 ${
                              isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-95'
                            }`}
                            style={{ backgroundColor: tokens.accentLeft }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="block text-sm sm:text-[15px] font-bold tracking-[0.01em] truncate"
                                style={{
                                  color: isSelected
                                    ? chrome.scoreText.gold
                                    : isLocked
                                      ? 'rgba(255, 253, 246, 0.82)'
                                      : chrome.nameText,
                                }}
                              >
                                {label}
                              </span>
                              {isLocked && (
                                <span
                                  data-testid={`style-locked-badge-${style}`}
                                  className="text-[11px] font-bold tracking-[0.03em] whitespace-nowrap shrink-0"
                                  style={{ color: chrome.logo.accentMid, opacity: 0.92 }}
                                >
                                  {isPl ? 'Zablokowane' : 'Locked'}
                                </span>
                              )}
                            </div>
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

                      {isLocked && reqText && (
                        <div className="pl-4 text-[11.5px] leading-snug" style={{ color: chrome.scoreText.gold, opacity: 0.92 }}>
                          {isSkull ? (
                            <ul data-testid="skull-conditions-list" className="space-y-1 mt-0.5">
                              {skullChecklist.map((item) => (
                                <li
                                  key={item.key}
                                  data-testid={`skull-condition-${item.key}`}
                                  data-met={item.met ? 'true' : 'false'}
                                  className="flex items-center gap-2"
                                >
                                  <span
                                    aria-hidden="true"
                                    data-testid={`skull-condition-dot-${item.key}`}
                                    className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 transition-all duration-200 ${
                                      item.met
                                        ? 'bg-emerald-400 border border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.65)]'
                                        : 'bg-transparent border-[1.5px] border-amber-300/80'
                                    }`}
                                  />
                                  <span
                                    className={
                                      item.met
                                        ? 'text-emerald-300 line-through decoration-emerald-300/90 opacity-85'
                                        : ''
                                    }
                                  >
                                    {isPl ? item.labelPl : item.labelEn}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p>{reqText}</p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Preview balls + optional padlock overlay + desktop right flanking diamond */}
                    <div className="relative z-10 flex items-center justify-center sm:justify-end gap-3 shrink-0">
                      <div
                        className="relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-lg overflow-hidden"
                        style={{
                          background: 'rgba(5, 8, 18, 0.36)',
                          border: '1px solid rgba(255, 253, 246, 0.06)',
                        }}
                      >
                        <div
                          className={`flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-300 ${
                            isLocked ? 'blur-[2.5px] grayscale-[0.55] brightness-[0.5]' : ''
                          }`}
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
                        {isLocked && (
                          <div
                            data-testid={`style-padlock-${style}`}
                            className="absolute inset-0 flex items-center justify-center bg-black/30"
                            aria-hidden="true"
                          >
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
                              style={{
                                background: 'rgba(10, 14, 26, 0.84)',
                                border: `1px solid ${chrome.logo.rimColor}`,
                              }}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="w-4 h-4"
                                fill="none"
                                stroke={chrome.scoreText.gold}
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <rect x="4" y="11" width="16" height="10" rx="2" />
                                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                              </svg>
                            </div>
                          </div>
                        )}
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
