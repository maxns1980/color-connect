import React, { useId } from 'react';
import { HighScoreEntry } from '../types';
import { BackgroundTheme } from '../lib/backgrounds';
import CrestRail from './CrestRail';
import {
  formatLeaderboardScore,
  getLeaderboardChromePalette,
  getRankOrbSpec,
  getRankTier,
} from '../lib/leaderboard';

interface LeaderboardTableProps {
  entries: HighScoreEntry[];
  theme: BackgroundTheme | null;
  language: 'en' | 'pl';
  variant?: 'full' | 'compact';
  title?: string;
  isLoading?: boolean;
  errorMessage?: string | null;
  loadingText?: string;
  emptyText?: string;
  isDaily?: boolean;
  className?: string;
}

const RankOrbBadge: React.FC<{
  rank: number;
  strokeDark: string;
  compact?: boolean;
}> = ({ rank, strokeDark, compact = false }) => {
  const uid = useId().replace(/:/g, '');
  const spec = getRankOrbSpec(rank, strokeDark);

  if (!spec) {
    return null;
  }

  const sizeClass = compact ? 'w-7 h-7' : rank === 1 ? 'w-9 h-9' : 'w-8 h-8';
  const radius = rank === 1 ? 15.5 : 14.5;
  const gradId = `${uid}-orb`;
  const glowId = `${uid}-glow`;

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${sizeClass} shrink-0 overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor={spec.hi} />
          <stop offset="50%" stopColor={spec.mid} />
          <stop offset="100%" stopColor={spec.deep} />
        </radialGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={spec.glowColor} />
          <stop offset="100%" stopColor={spec.glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="20" cy="20" r="20" fill={`url(#${glowId})`} />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill={`url(#${gradId})`}
        stroke={spec.stroke}
        strokeWidth="2.4"
      />
      {/* Specular highlight positioned cleanly above digit so numeral stays crisp */}
      <ellipse
        cx={20 - radius * 0.22}
        cy={20 - radius * 0.56}
        rx={radius * 0.30}
        ry={radius * 0.13}
        fill="#FFFFFF"
        opacity="0.56"
        transform={`rotate(-18 ${20 - radius * 0.22} ${20 - radius * 0.56})`}
      />
      {/* Bottom bounce rim light */}
      <path
        d={`M ${20 - radius * 0.42} ${20 + radius * 0.62} Q 20 ${20 + radius * 0.80} ${20 + radius * 0.42} ${20 + radius * 0.62}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.30"
      />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fontFamily="'Outfit', sans-serif"
        fontWeight="900"
        fontSize={rank === 1 ? '16' : '14.5'}
        fill={spec.labelColor}
      >
        {rank}
      </text>
    </svg>
  );
};

const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  theme,
  language,
  variant = 'full',
  title,
  isLoading = false,
  errorMessage = null,
  loadingText = language === 'pl' ? 'Ładowanie wyników...' : 'Loading scores...',
  emptyText = language === 'pl' ? 'Brak najlepszych wyników. Bądź pierwszy!' : 'No high scores yet. Be the first!',
  isDaily = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const chrome = getLeaderboardChromePalette(theme);
  const isCompact = variant === 'compact';
  const visibleEntries = entries.slice(0, isCompact ? 3 : 10);

  const playerHeader = language === 'pl' ? 'Gracz' : 'Player';
  const scoreHeader = language === 'pl' ? 'Wynik' : 'Score';

  return (
    <section
      aria-label={title ?? (language === 'pl' ? 'Tabela wyników' : 'Leaderboard')}
      className={`relative w-full ${isCompact ? 'max-w-md' : 'max-w-[500px]'} ${className}`}
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      {/* Top ornamental rail overlapping frame edge */}
      <div className="relative z-20 -mb-2 px-4 sm:px-8">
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
        className={`relative z-10 rounded-[22px] backdrop-blur-md overflow-hidden ${isCompact ? 'px-4 py-3.5 sm:px-5' : 'px-3 py-3 sm:px-5 sm:py-3.5'}`}
        style={{
          background: chrome.panelBg,
          border: `1px solid ${chrome.logo.rimColor}`,
          boxShadow: chrome.panelShadow,
        }}
      >
        {/* Subtle ambient corner glow behind top rows mirroring the logo halo */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[340px] h-[160px] rounded-full opacity-55"
          style={{
            background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
          }}
          aria-hidden="true"
        />

        {isCompact && title && (
          <div className="relative mb-3 text-center">
            <h2
              title={title}
              className="h-7 leading-7 text-base sm:text-lg font-extrabold tracking-[0.1em] uppercase whitespace-nowrap truncate"
              style={{
                background: `linear-gradient(180deg, ${chrome.logo.textTop} 0%, ${chrome.logo.textBottom} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {title}
            </h2>
            <div
              className="mx-auto mt-2 h-px w-4/5"
              style={{ background: chrome.dividerGradient }}
              aria-hidden="true"
            />
          </div>
        )}

        {!isCompact && (
          <div className="relative">
            <div
              className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-2.5 sm:gap-3 px-2 sm:px-3 pb-2 text-[11px] font-bold tracking-[0.18em] uppercase"
              style={{ color: chrome.headerText }}
              aria-hidden="true"
            >
              <span className="text-center">#</span>
              <span>{playerHeader}</span>
              <span className="text-right">{scoreHeader}</span>
            </div>
            <div
              className="h-px w-full mb-1.5"
              style={{ background: chrome.dividerGradient }}
              aria-hidden="true"
            />
          </div>
        )}

        {visibleEntries.length === 0 && !isLoading && !errorMessage ? (
          <div
            className={`relative ${
              isCompact ? 'h-[144px]' : 'h-[520px]'
            } flex items-center justify-center px-2 text-center text-sm sm:text-base font-medium`}
            style={{ color: chrome.dateText }}
          >
            <span>{emptyText}</span>
          </div>
        ) : isLoading || errorMessage ? (
          <div
            className={`relative ${
              isCompact ? 'h-[144px]' : 'h-[520px]'
            } flex items-center justify-center px-2 text-center text-sm sm:text-base font-medium`}
            style={{ color: errorMessage ? '#FDA4AF' : chrome.dateText }}
          >
            <span>{isLoading ? loadingText : errorMessage}</span>
          </div>
        ) : (
          <ol className={`relative ${isCompact ? 'h-[144px] flex flex-col gap-1.5' : 'h-[520px] flex flex-col justify-between'}`}>
            {Array.from({ length: isCompact ? 3 : 10 }).map((_, index) => {
              const entry = visibleEntries[index];
              const rank = index + 1;
              const tier = getRankTier(rank);
              const isPodium = tier !== 'standard';
              const formattedScore = entry ? formatLeaderboardScore(entry.score, language) : '';

              return (
                <li
                  key={`row-${rank}`}
                  className={`relative ${isCompact ? 'h-[44px] shrink-0' : 'h-[48px] shrink-0'} ${!isCompact && rank === 3 ? 'mb-1' : ''}`}
                >
                  <div
                    className={`grid ${
                      isCompact
                        ? 'h-full grid-cols-[34px_minmax(0,1fr)_96px] sm:grid-cols-[34px_minmax(0,1fr)_108px] gap-2.5 px-2.5 overflow-hidden'
                        : isPodium
                          ? 'h-full grid-cols-[40px_minmax(0,1fr)_auto] gap-2.5 sm:gap-3 px-2 sm:px-3'
                          : 'h-full grid-cols-[40px_minmax(0,1fr)_auto] gap-2.5 sm:gap-3 px-2 sm:px-3'
                    } items-center rounded-xl transition-colors duration-150`}
                    style={{
                      background: entry && isPodium ? chrome.podiumRowBg[tier] : undefined,
                      border: entry && isPodium ? `1px solid ${chrome.podiumBorder[tier]}` : '1px solid transparent',
                    }}
                    onMouseEnter={(e) => {
                      if (entry && !isPodium) {
                        e.currentTarget.style.backgroundColor = chrome.rowHoverBg;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (entry && !isPodium) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    {/* Rank column: glossy 3D orb medallions for Top 3, sculpted numerals for 4–10 */}
                    <div className="flex items-center justify-center">
                      {entry ? (
                        isPodium ? (
                          <RankOrbBadge
                            rank={rank}
                            strokeDark={chrome.logo.strokeDark}
                            compact={isCompact}
                          />
                        ) : (
                          <span
                            className="text-sm sm:text-[15px] font-bold tabular-nums"
                            style={{ color: chrome.standardRankText }}
                          >
                            {rank}
                          </span>
                        )
                      ) : (
                        <span
                          className="text-sm sm:text-[15px] font-bold tabular-nums opacity-30"
                          style={{ color: chrome.standardRankText }}
                        >
                          {rank}
                        </span>
                      )}
                    </div>

                    {/* Player name + quiet unboxed date */}
                    <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 justify-center sm:justify-start text-left">
                      {entry ? (
                        <>
                          <span
                            className={`block w-full truncate leading-tight ${
                              isCompact
                                ? 'text-[15px] font-semibold'
                                : rank === 1
                                  ? 'text-[16px] sm:text-[17px] font-bold'
                                  : isPodium
                                    ? 'text-[15px] sm:text-[16px] font-bold'
                                    : 'text-[15px] font-semibold'
                            }`}
                            style={{ color: chrome.nameText }}
                            title={entry.name}
                          >
                            {entry.name}
                          </span>
                          {!isCompact && !isDaily && entry.date && (
                            <span
                              className="text-[11px] font-medium tabular-nums tracking-[0.03em] leading-none shrink-0 mt-0.5 sm:mt-0"
                              style={{ color: chrome.dateText, fontFamily: "'Share Tech Mono', monospace" }}
                            >
                              {entry.date}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-sm italic opacity-25" style={{ color: chrome.dateText }}>
                          {language === 'pl' ? '— wolne miejsce —' : '— open slot —'}
                        </span>
                      )}
                    </div>

                    {/* Score column: right-aligned tabular Outfit numeral */}
                    <div className="min-w-0 text-right shrink-0 pl-2">
                      {entry ? (
                        <span
                          title={formattedScore}
                          className={`block tabular-nums leading-none whitespace-nowrap tracking-[0.02em] ${
                            isCompact
                              ? 'text-base font-bold truncate'
                              : rank === 1
                                ? 'text-lg sm:text-[21px] font-extrabold'
                                : isPodium
                                  ? 'text-[17px] sm:text-[19px] font-extrabold'
                                  : 'text-[15px] sm:text-[17px] font-bold'
                          }`}
                          style={{
                            color: chrome.scoreText[tier],
                            textShadow:
                              rank === 1
                                ? '0 0 18px rgba(244, 202, 115, 0.35)'
                                : isPodium
                                  ? '0 1px 10px rgba(0, 0, 0, 0.5)'
                                  : 'none',
                          }}
                        >
                          {formattedScore}
                        </span>
                      ) : (
                        <span className="text-sm tabular-nums opacity-20" style={{ color: chrome.scoreText.standard }}>
                          0
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Bottom ornamental rail echoing TitleLogo bottom divider */}
      <div className="relative z-20 -mt-2 px-6 sm:px-10">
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
  );
};

export default LeaderboardTable;
