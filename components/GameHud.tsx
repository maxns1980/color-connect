import React from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { formatLeaderboardScore, getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import {
  COMBO_DURATION_MS,
  ComboState,
  getComboThemeColors,
  isComboBarVisible,
} from '../lib/combo';

interface GameHudProps {
  theme: BackgroundTheme | null;
  language: 'en' | 'pl';
  scoreLabel: string;
  score: number;
  timeLabel: string;
  formattedTime: string;
  isTimeLow: boolean;
  rankDisplay: string | null;
  widthPx: number;
  onPause?: () => void;
  pauseLabel?: string;
  pauseAriaLabel?: string;
  isPaused?: boolean;
  modeBadge?: string | null;
  comboState?: ComboState;
  comboTimerPaused?: boolean;
}

const GameHud: React.FC<GameHudProps> = ({
  theme,
  language,
  scoreLabel,
  score,
  timeLabel,
  formattedTime,
  isTimeLow,
  rankDisplay,
  widthPx,
  onPause,
  pauseLabel,
  pauseAriaLabel,
  isPaused = false,
  modeBadge = null,
  comboState,
  comboTimerPaused = false,
}) => {
  const chrome = getLeaderboardChromePalette(theme);
  const surfaceTokens = getSculptedButtonTokens('secondary', theme, false);
  const showComboBar = comboState ? isComboBarVisible(comboState) : false;
  const comboColors = getComboThemeColors(comboState?.multiplier ?? 1);

  return (
    <div
      className="flex flex-col items-center"
      style={{ width: `${widthPx}px`, maxWidth: '100%' }}
    >
      {modeBadge && (
        <div
          data-testid="daily-mode-badge"
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em]"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.accentMid}`,
            color: chrome.scoreText.gold,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.45)',
          }}
        >
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: chrome.scoreText.gold }}
          />
          <span>{modeBadge}</span>
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: chrome.scoreText.gold }}
          />
        </div>
      )}
      <div
        className="relative w-full overflow-hidden rounded-[16px] backdrop-blur-md px-3.5 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2"
        style={{
          background: chrome.panelBg,
          border: `1px solid ${chrome.logo.rimColor}`,
          boxShadow: chrome.panelShadow,
        }}
      >
        {/* Top specular bevel matching LeaderboardTable & SculptedButton */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-[44%] rounded-b-full opacity-45"
          style={{
            background: `linear-gradient(180deg, ${surfaceTokens.topSheen} 0%, transparent 100%)`,
          }}
        />

        {/* Bottom ornamental filament */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 bottom-0 h-px opacity-75"
          style={{ background: chrome.dividerGradient }}
        />

        {/* Left: Score */}
        <div className="relative z-10 flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: chrome.scoreText.gold }}
          />
          <span
            className="text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] shrink-0"
            style={{ color: chrome.headerText }}
          >
            {scoreLabel}
          </span>
          <span
            data-testid="game-score-value"
            className="text-base sm:text-xl font-extrabold tabular-nums truncate"
            style={{ color: chrome.scoreText.gold }}
          >
            {formatLeaderboardScore(score, language)}
          </span>
        </div>

        {/* Center ornamental divider */}
        <div
          aria-hidden="true"
          className="relative z-10 hidden sm:flex items-center gap-1.5 opacity-65 shrink-0"
        >
          <span className="w-4 h-px" style={{ backgroundColor: chrome.logo.accentStart }} />
          <span
            className="w-1.5 h-1.5 rotate-45"
            style={{ backgroundColor: chrome.logo.accentMid }}
          />
          <span className="w-4 h-px" style={{ backgroundColor: chrome.logo.accentEnd }} />
        </div>

        {/* Right: Countdown timer */}
        <div className="relative z-10 flex items-center gap-2 shrink-0">
          <span
            className="text-xs sm:text-sm font-semibold uppercase tracking-[0.06em]"
            style={{ color: chrome.headerText }}
          >
            {timeLabel}
          </span>
          <span
            data-testid="game-time-value"
            className={`text-base sm:text-xl font-extrabold tabular-nums ${
              isTimeLow ? 'animate-pulse text-rose-400' : ''
            }`}
            style={isTimeLow ? undefined : { color: '#6EE7B7' }}
          >
            {formattedTime}
          </span>
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: isTimeLow ? '#FB7185' : '#6EE7B7' }}
          />
          {onPause && (
            <button
              type="button"
              data-testid="game-pause-button"
              onClick={onPause}
              disabled={isPaused}
              aria-label={pauseAriaLabel || pauseLabel || 'Pause'}
              aria-pressed={isPaused}
              title={pauseAriaLabel || pauseLabel || 'Pause'}
              className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-semibold text-xs uppercase tracking-[0.06em] transition-all duration-150 hover:brightness-125 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:opacity-60 disabled:cursor-default cursor-pointer shrink-0"
              style={{
                background: surfaceTokens.background,
                border: `1px solid ${chrome.logo.rimColor}`,
                color: chrome.logo.textTop,
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5 shrink-0"
                fill="currentColor"
              >
                <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
              </svg>
              {pauseLabel && (
                <span className="hidden sm:inline">{pauseLabel}</span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Fixed-height combo timer bar directly beneath HUD (0 layout shift) */}
      <div
        className="w-full h-2.5 mt-1 flex items-center gap-2 px-1"
        aria-hidden={!showComboBar}
      >
        {showComboBar && comboState && (
          <>
            <span
              data-testid="combo-hud-badge"
              className="text-[10px] font-black uppercase tracking-[0.08em] leading-none shrink-0 tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
              style={{ color: comboColors.text }}
            >
              {comboState.multiplier >= 2 ? `COMBO x${comboState.multiplier}` : 'COMBO'}
            </span>
            <div
              className="relative flex-1 h-1.5 rounded-full overflow-hidden"
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <div
                key={comboState.deadlineVersion}
                data-testid="combo-timer-bar"
                className="h-full w-full rounded-full animate-comboBarShrink"
                style={{
                  background: `linear-gradient(90deg, ${comboColors.barStart} 0%, ${comboColors.barEnd} 100%)`,
                  animationDuration: `${COMBO_DURATION_MS}ms`,
                  animationPlayState: comboTimerPaused ? 'paused' : 'running',
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Live rank status slot with fixed height so board never shifts on first score */}
      <div className="h-5 mt-0.5 flex items-center justify-center" role="status">
        {rankDisplay && (
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-1 h-1 rotate-45"
              style={{ backgroundColor: chrome.scoreText.gold }}
            />
            <span
              className="text-xs sm:text-sm font-semibold tracking-[0.02em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]"
              style={{ color: chrome.scoreText.gold }}
            >
              {rankDisplay}
            </span>
            <span
              aria-hidden="true"
              className="w-1 h-1 rotate-45"
              style={{ backgroundColor: chrome.scoreText.gold }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default GameHud;
