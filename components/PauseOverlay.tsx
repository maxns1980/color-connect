import React, { useId } from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getOpaquePausePanelBackground, PausePhase } from '../lib/pause';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';
import TitleLogo from './TitleLogo';

interface PauseOverlayProps {
  phase: Exclude<PausePhase, 'playing'>;
  countdown: number;
  theme: BackgroundTheme | null;
  titleText: string;
  resumingLabel: string;
  resumeLabel: string;
  restartLabel: string;
  menuLabel: string;
  shortcutHint: string;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

const PauseOverlay: React.FC<PauseOverlayProps> = ({
  phase,
  countdown,
  theme,
  titleText,
  resumingLabel,
  resumeLabel,
  restartLabel,
  menuLabel,
  shortcutHint,
  onResume,
  onRestart,
  onMenu,
}) => {
  const uid = useId().replace(/:/g, '');
  const chrome = getLeaderboardChromePalette(theme);
  const opaqueBackground = getOpaquePausePanelBackground(theme);
  const isResuming = phase === 'resuming';

  return (
    <div
      data-testid="pause-overlay"
      data-pause-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label={isResuming ? `${resumingLabel} ${countdown}` : titleText}
      className="absolute inset-0 z-30 rounded-[22px] flex flex-col items-center justify-center px-4 py-5 text-center select-none"
      style={{
        background: opaqueBackground,
        border: `1px solid ${chrome.logo.rimColor}`,
        boxShadow: chrome.panelShadow,
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      {/* Subtle geometric texture clipped inside rounded corners */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[22px] overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(${chrome.logo.accentMid} 1px, transparent 1px)`,
            backgroundSize: '22px 22px',
          }}
        />
      </div>

      {/* Top & bottom ornamental CrestRails matching GameBoard */}
      <div className="pointer-events-none absolute -top-2 inset-x-8 sm:inset-x-12 z-20">
        <CrestRail
          uid={uid}
          position="top"
          accentStart={chrome.logo.accentStart}
          accentMid={chrome.logo.accentMid}
          accentEnd={chrome.logo.accentEnd}
          strokeDark={chrome.logo.strokeDark}
        />
      </div>
      <div className="pointer-events-none absolute -bottom-2 inset-x-10 sm:inset-x-14 z-20">
        <CrestRail
          uid={uid}
          position="bottom"
          accentStart={chrome.logo.accentStart}
          accentMid={chrome.logo.accentMid}
          accentEnd={chrome.logo.accentEnd}
          strokeDark={chrome.logo.strokeDark}
        />
      </div>

      {/* Inner decorative hairline border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[14px]"
        style={{
          border: `1px solid rgba(255, 253, 246, 0.14)`,
          boxShadow: `inset 0 2px 18px rgba(0, 0, 0, 0.45)`,
        }}
      />

      <div className="relative z-10 flex flex-col items-center w-full max-w-[270px]">
        <TitleLogo
          theme={theme}
          variant="compact"
          className="mb-3 max-w-[250px] sm:max-w-[290px]"
        />

        <div className="w-full flex items-center gap-2 mb-3 opacity-80" aria-hidden="true">
          <span className="flex-1 h-px" style={{ background: chrome.dividerGradient }} />
          <span
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: chrome.logo.accentMid }}
          />
          <span className="flex-1 h-px" style={{ background: chrome.dividerGradient }} />
        </div>

        {isResuming ? (
          <div className="flex flex-col items-center py-4">
            <p
              className="text-sm sm:text-base font-semibold uppercase tracking-[0.12em] mb-3"
              style={{ color: chrome.headerText }}
            >
              {resumingLabel}
            </p>
            <div
              key={countdown}
              data-testid="resume-countdown-value"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center animate-fadeInScaleUp"
              style={{
                background: 'radial-gradient(circle at 35% 30%, #FEF08A 0%, #F59E0B 55%, #92400E 100%)',
                border: `3px solid ${chrome.logo.strokeDark}`,
                boxShadow: `0 12px 32px rgba(0, 0, 0, 0.6), 0 0 28px rgba(250, 204, 21, 0.35)`,
                animationDuration: '350ms',
              }}
            >
              <span
                className="text-5xl sm:text-6xl font-black tabular-nums leading-none"
                style={{ color: '#1F1304' }}
              >
                {countdown}
              </span>
            </div>
          </div>
        ) : (
          <>
            <h2
              data-testid="pause-title"
              className="text-3xl sm:text-4xl font-extrabold uppercase tracking-[0.14em] mb-5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.75)]"
              style={{ color: chrome.logo.textTop }}
            >
              {titleText}
            </h2>

            <div className="flex flex-col gap-3 w-full">
              <SculptedButton
                variant="primary"
                theme={theme}
                size="md"
                onClick={onResume}
                data-testid="pause-resume-button"
                className="w-full"
              >
                {resumeLabel}
              </SculptedButton>
              <SculptedButton
                variant="accent"
                theme={theme}
                size="md"
                onClick={onRestart}
                data-testid="pause-restart-button"
                className="w-full"
              >
                {restartLabel}
              </SculptedButton>
              <SculptedButton
                variant="back"
                theme={theme}
                size="md"
                onClick={onMenu}
                data-testid="pause-menu-button"
                className="w-full"
              >
                {menuLabel}
              </SculptedButton>
            </div>

            <p
              className="mt-4 text-[11px] sm:text-xs tracking-[0.03em] opacity-75"
              style={{ color: chrome.nameText }}
            >
              {shortcutHint}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default PauseOverlay;
