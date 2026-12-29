import React, { useId } from 'react';
import { BackgroundTheme, getTitleLogoPalette } from '../lib/backgrounds';

interface TitleLogoProps {
  theme: BackgroundTheme | null;
  variant?: 'hero' | 'compact' | 'section';
  titleText?: string;
  subtitleText?: string;
  ariaLabel?: string;
  className?: string;
}

const ORB_SPECS = [
  { key: 'blue', cx: 214, cy: 50, r: 13, hi: '#93C5FD', mid: '#3B82F6', deep: '#1D4ED8' },
  { key: 'green', cx: 266, cy: 34, r: 14.5, hi: '#86EFAC', mid: '#22C55E', deep: '#15803D' },
  { key: 'gold', cx: 320, cy: 27, r: 17.5, hi: '#FEF08A', mid: '#FACC15', deep: '#B45309' },
  { key: 'red', cx: 374, cy: 34, r: 14.5, hi: '#FCA5A5', mid: '#EF4444', deep: '#991B1B' },
  { key: 'pearl', cx: 426, cy: 50, r: 13, hi: '#FFFFFF', mid: '#E2E8F0', deep: '#64748B' },
] as const;

const COMPACT_ORBS = [
  { key: 'blue', cx: 18, cy: 32, r: 8.5, hi: '#93C5FD', mid: '#3B82F6', deep: '#1D4ED8' },
  { key: 'gold', cx: 40, cy: 20, r: 10, hi: '#FEF08A', mid: '#FACC15', deep: '#B45309' },
  { key: 'green', cx: 62, cy: 32, r: 8.5, hi: '#86EFAC', mid: '#22C55E', deep: '#15803D' },
] as const;

const TitleLogo: React.FC<TitleLogoProps> = ({
  theme,
  variant = 'hero',
  titleText,
  subtitleText,
  ariaLabel,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = getTitleLogoPalette(theme);

  if (variant === 'compact') {
    const textGradId = `${uid}-c-text`;
    const accentGradId = `${uid}-c-accent`;
    const shadowId = `${uid}-c-shadow`;

    return (
      <div className={`inline-flex items-center justify-center select-none ${className}`}>
        <svg
          viewBox="0 0 436 52"
          className="h-9 sm:h-10 w-auto overflow-visible"
          role="img"
          aria-label="Color Connect"
        >
          <defs>
            <linearGradient id={textGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.textTop} />
              <stop offset="100%" stopColor={palette.textBottom} />
            </linearGradient>
            <linearGradient id={accentGradId} gradientUnits="userSpaceOnUse" x1="18" y1="0" x2="416" y2="0">
              <stop offset="0%" stopColor={palette.accentStart} />
              <stop offset="50%" stopColor={palette.accentMid} />
              <stop offset="100%" stopColor={palette.accentEnd} />
            </linearGradient>
            <filter id={shadowId} x="-15%" y="-30%" width="130%" height="170%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.65" />
            </filter>
            {COMPACT_ORBS.map((orb) => (
              <radialGradient key={orb.key} id={`${uid}-co-${orb.key}`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={orb.hi} />
                <stop offset="48%" stopColor={orb.mid} />
                <stop offset="100%" stopColor={orb.deep} />
              </radialGradient>
            ))}
          </defs>

          <g filter={`url(#${shadowId})`}>
            {/* Connecting curve linking the 3 mini orbs */}
            <path
              d="M 18 32 Q 40 12 62 32"
              fill="none"
              stroke={`url(#${accentGradId})`}
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.92"
            />
            {COMPACT_ORBS.map((orb) => (
              <g key={orb.key}>
                <circle
                  cx={orb.cx}
                  cy={orb.cy}
                  r={orb.r}
                  fill={`url(#${uid}-co-${orb.key})`}
                  stroke={palette.strokeDark}
                  strokeWidth="2.2"
                />
                <ellipse
                  cx={orb.cx - orb.r * 0.28}
                  cy={orb.cy - orb.r * 0.3}
                  rx={orb.r * 0.32}
                  ry={orb.r * 0.18}
                  fill="#FFFFFF"
                  opacity="0.72"
                  transform={`rotate(-24 ${orb.cx - orb.r * 0.28} ${orb.cy - orb.r * 0.3})`}
                />
              </g>
            ))}

            {/* Sculpted compact wordmark */}
            <text
              x="86"
              y="36"
              fontFamily="'Outfit', sans-serif"
              fontWeight="900"
              fontSize="31"
              letterSpacing="3.5"
              fill={`url(#${textGradId})`}
              stroke={palette.strokeDark}
              strokeWidth="6.5"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              COLOR{' '}
              <tspan fill={palette.subTextFill} fontWeight="800" fontSize="27" letterSpacing="4">
                CONNECT
              </tspan>
            </text>

            {/* Subtle underline filament */}
            <line
              x1="88"
              y1="44"
              x2="416"
              y2="44"
              stroke={`url(#${accentGradId})`}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'section') {
    const resolvedTitle = titleText ?? 'Opcje';
    const label = resolvedTitle.toUpperCase();
    const letterSpacing = label.length >= 10 ? 7 : label.length >= 7 ? 10 : 14;
    const fontSize = label.length >= 10 ? 54 : label.length >= 7 ? 66 : 76;
    const textX = 320 + letterSpacing / 2;

    const haloGradId = `${uid}-s-halo`;
    const textGradId = `${uid}-s-text`;
    const accentGradId = `${uid}-s-accent`;
    const wingLeftTopGradId = `${uid}-s-wing-lt`;
    const wingRightTopGradId = `${uid}-s-wing-rt`;
    const wingLeftBotGradId = `${uid}-s-wing-lb`;
    const wingRightBotGradId = `${uid}-s-wing-rb`;
    const dropShadowId = `${uid}-s-shadow`;
    const softGlowId = `${uid}-s-glow`;

    return (
      <div className={`w-full max-w-[520px] px-2 flex flex-col items-center select-none ${className}`}>
        <svg
          viewBox="0 0 640 166"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={ariaLabel ?? resolvedTitle}
        >
          <defs>
            <radialGradient id={haloGradId} cx="50%" cy="52%" r="50%">
              <stop offset="0%" stopColor={palette.haloColor} />
              <stop offset="55%" stopColor={palette.haloColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={palette.haloColor} stopOpacity="0" />
            </radialGradient>

            <linearGradient id={textGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.textTop} />
              <stop offset="60%" stopColor={palette.textTop} stopOpacity="0.96" />
              <stop offset="100%" stopColor={palette.textBottom} />
            </linearGradient>

            <linearGradient id={accentGradId} gradientUnits="userSpaceOnUse" x1="214" y1="0" x2="426" y2="0">
              <stop offset="0%" stopColor={palette.accentStart} />
              <stop offset="50%" stopColor={palette.accentMid} />
              <stop offset="100%" stopColor={palette.accentEnd} />
            </linearGradient>

            <linearGradient id={wingLeftTopGradId} gradientUnits="userSpaceOnUse" x1="92" y1="0" x2="196" y2="0">
              <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0" />
              <stop offset="100%" stopColor={palette.accentStart} stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id={wingRightTopGradId} gradientUnits="userSpaceOnUse" x1="444" y1="0" x2="548" y2="0">
              <stop offset="0%" stopColor={palette.accentEnd} stopOpacity="0.88" />
              <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={wingLeftBotGradId} gradientUnits="userSpaceOnUse" x1="112" y1="0" x2="296" y2="0">
              <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0" />
              <stop offset="100%" stopColor={palette.accentMid} stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id={wingRightBotGradId} gradientUnits="userSpaceOnUse" x1="344" y1="0" x2="528" y2="0">
              <stop offset="0%" stopColor={palette.accentMid} stopOpacity="0.9" />
              <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0" />
            </linearGradient>

            <filter id={dropShadowId} x="-15%" y="-25%" width="130%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#000000" floodOpacity="0.72" />
            </filter>

            <filter id={softGlowId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {ORB_SPECS.map((orb) => (
              <radialGradient key={orb.key} id={`${uid}-so-${orb.key}`} cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor={orb.hi} />
                <stop offset="48%" stopColor={orb.mid} />
                <stop offset="100%" stopColor={orb.deep} />
              </radialGradient>
            ))}
          </defs>

          <ellipse cx="320" cy="88" rx="260" ry="74" fill={`url(#${haloGradId})`} />

          <g filter={`url(#${dropShadowId})`}>
            {/* Flanking wings beside the 5-orb arc */}
            <line x1="92" y1="50" x2="196" y2="50" stroke={`url(#${wingLeftTopGradId})`} strokeWidth="2" strokeLinecap="round" />
            <line x1="444" y1="50" x2="548" y2="50" stroke={`url(#${wingRightTopGradId})`} strokeWidth="2" strokeLinecap="round" />

            {/* Glowing connecting arc through the 5 game orbs */}
            <path
              d="M 214 50 Q 266 28 320 27 Q 374 28 426 50"
              fill="none"
              stroke={`url(#${accentGradId})`}
              strokeWidth="5.5"
              strokeLinecap="round"
              filter={`url(#${softGlowId})`}
              opacity="0.92"
            />

            {ORB_SPECS.map((orb) => (
              <g key={orb.key}>
                <circle
                  cx={orb.cx}
                  cy={orb.cy}
                  r={orb.r}
                  fill={`url(#${uid}-so-${orb.key})`}
                  stroke={palette.strokeDark}
                  strokeWidth="3"
                />
                <ellipse
                  cx={orb.cx - orb.r * 0.28}
                  cy={orb.cy - orb.r * 0.3}
                  rx={orb.r * 0.33}
                  ry={orb.r * 0.19}
                  fill="#FFFFFF"
                  opacity="0.78"
                  transform={`rotate(-25 ${orb.cx - orb.r * 0.28} ${orb.cy - orb.r * 0.3})`}
                />
                <path
                  d={`M ${orb.cx - orb.r * 0.45} ${orb.cy + orb.r * 0.55} Q ${orb.cx} ${orb.cy + orb.r * 0.8} ${orb.cx + orb.r * 0.45} ${orb.cy + orb.r * 0.55}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.28"
                />
              </g>
            ))}

            {/* Sculpted section heading: extrusion shadow + main gradient fill with clean outer contour */}
            <text
              x={textX}
              y="129"
              textAnchor="middle"
              fontFamily="'Outfit', sans-serif"
              fontWeight="900"
              fontSize={fontSize}
              letterSpacing={letterSpacing}
              fill={palette.strokeDark}
              stroke={palette.strokeDark}
              strokeWidth="14"
              strokeLinejoin="round"
              opacity="0.88"
            >
              {label}
            </text>
            <text
              x={textX}
              y="123"
              textAnchor="middle"
              fontFamily="'Outfit', sans-serif"
              fontWeight="900"
              fontSize={fontSize}
              letterSpacing={letterSpacing}
              fill={`url(#${textGradId})`}
              stroke={palette.strokeDark}
              strokeWidth="11"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              {label}
            </text>

            {/* Bottom ornamental filament divider with flanking & central diamonds */}
            <line
              x1="112"
              y1="150"
              x2="296"
              y2="150"
              stroke={`url(#${wingLeftBotGradId})`}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <polygon
              points="302,150 305.5,146.5 309,150 305.5,153.5"
              fill={palette.accentStart}
              opacity="0.9"
            />
            <polygon
              points="320,143.5 326.5,150 320,156.5 313.5,150"
              fill={palette.accentMid}
              stroke={palette.strokeDark}
              strokeWidth="1.4"
            />
            <polygon
              points="331,150 334.5,146.5 338,150 334.5,153.5"
              fill={palette.accentEnd}
              opacity="0.9"
            />
            <line
              x1="344"
              y1="150"
              x2="528"
              y2="150"
              stroke={`url(#${wingRightBotGradId})`}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    );
  }

  const heroTopText = (titleText ?? 'COLOR').toUpperCase();
  const heroSubText = (subtitleText ?? 'CONNECT').toUpperCase();
  const heroAriaLabel = ariaLabel ?? (titleText || subtitleText ? `${titleText ?? ''} ${subtitleText ?? ''}`.trim() : 'Color Connect');

  const topFontSize = heroTopText.length <= 6 ? 82 : heroTopText.length <= 8 ? 70 : heroTopText.length <= 11 ? 58 : 44;
  const topLetterSpacing = heroTopText.length <= 6 ? 12 : heroTopText.length <= 8 ? 9 : heroTopText.length <= 11 ? 7 : 4.5;
  const topTextX = 320 + topLetterSpacing / 2;

  const subFontSize = heroSubText.length <= 4 ? 38 : heroSubText.length <= 8 ? 38 : heroSubText.length >= 12 ? 26 : 30;
  const subLetterSpacing = heroSubText.length <= 4 ? 16 : heroSubText.length <= 8 ? 14 : heroSubText.length >= 12 ? 5 : 6.5;
  const subTextX = 320 + subLetterSpacing / 2;
  const midDiamondLeft = heroSubText.length <= 4 ? 210 : heroSubText.length <= 8 ? 152 : heroSubText.length >= 12 ? 82 : 112;
  const midDiamondRight = 640 - midDiamondLeft;
  const midWingOuterLeft = heroSubText.length <= 4 ? 104 : heroSubText.length <= 8 ? 68 : heroSubText.length >= 12 ? 28 : 44;
  const midWingOuterRight = 640 - midWingOuterLeft;
  const midWingInnerLeft = midDiamondLeft - 10;
  const midWingInnerRight = midDiamondRight + 10;

  const haloGradId = `${uid}-halo`;
  const textGradId = `${uid}-text`;
  const subTextGradId = `${uid}-subtext`;
  const accentGradId = `${uid}-accent`;
  const wingLeftTopGradId = `${uid}-wing-lt`;
  const wingRightTopGradId = `${uid}-wing-rt`;
  const wingLeftMidGradId = `${uid}-wing-lm`;
  const wingRightMidGradId = `${uid}-wing-rm`;
  const wingLeftBotGradId = `${uid}-wing-lb`;
  const wingRightBotGradId = `${uid}-wing-rb`;
  const dropShadowId = `${uid}-shadow`;
  const softGlowId = `${uid}-glow`;

  return (
    <div className={`w-full max-w-[600px] px-2 flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox="0 0 640 204"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={heroAriaLabel}
      >
        <defs>
          <radialGradient id={haloGradId} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={palette.haloColor} />
            <stop offset="55%" stopColor={palette.haloColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={palette.haloColor} stopOpacity="0" />
          </radialGradient>

          <linearGradient id={textGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.textTop} />
            <stop offset="62%" stopColor={palette.textTop} stopOpacity="0.96" />
            <stop offset="100%" stopColor={palette.textBottom} />
          </linearGradient>

          <linearGradient id={subTextGradId} gradientUnits="userSpaceOnUse" x1="150" y1="0" x2="490" y2="0">
            <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0.92" />
            <stop offset="22%" stopColor={palette.subTextFill} />
            <stop offset="50%" stopColor={palette.textTop} />
            <stop offset="78%" stopColor={palette.subTextFill} />
            <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0.92" />
          </linearGradient>

          <linearGradient id={accentGradId} gradientUnits="userSpaceOnUse" x1="214" y1="0" x2="426" y2="0">
            <stop offset="0%" stopColor={palette.accentStart} />
            <stop offset="50%" stopColor={palette.accentMid} />
            <stop offset="100%" stopColor={palette.accentEnd} />
          </linearGradient>

          {/* Horizontal lines require userSpaceOnUse so bounding-box height 0 doesn't hide gradients */}
          <linearGradient id={wingLeftTopGradId} gradientUnits="userSpaceOnUse" x1="88" y1="0" x2="196" y2="0">
            <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0" />
            <stop offset="100%" stopColor={palette.accentStart} stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={wingRightTopGradId} gradientUnits="userSpaceOnUse" x1="444" y1="0" x2="552" y2="0">
            <stop offset="0%" stopColor={palette.accentEnd} stopOpacity="0.88" />
            <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={wingLeftMidGradId} gradientUnits="userSpaceOnUse" x1={midWingOuterLeft} y1="0" x2={midWingInnerLeft} y2="0">
            <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0" />
            <stop offset="100%" stopColor={palette.accentStart} stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id={wingRightMidGradId} gradientUnits="userSpaceOnUse" x1={midWingInnerRight} y1="0" x2={midWingOuterRight} y2="0">
            <stop offset="0%" stopColor={palette.accentEnd} stopOpacity="0.85" />
            <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={wingLeftBotGradId} gradientUnits="userSpaceOnUse" x1="176" y1="0" x2="306" y2="0">
            <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0" />
            <stop offset="100%" stopColor={palette.accentMid} stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={wingRightBotGradId} gradientUnits="userSpaceOnUse" x1="334" y1="0" x2="464" y2="0">
            <stop offset="0%" stopColor={palette.accentMid} stopOpacity="0.88" />
            <stop offset="100%" stopColor={palette.accentEnd} stopOpacity="0" />
          </linearGradient>

          <filter id={dropShadowId} x="-15%" y="-20%" width="130%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#000000" floodOpacity="0.7" />
          </filter>

          <filter id={softGlowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {ORB_SPECS.map((orb) => (
            <radialGradient key={orb.key} id={`${uid}-orb-${orb.key}`} cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor={orb.hi} />
              <stop offset="48%" stopColor={orb.mid} />
              <stop offset="100%" stopColor={orb.deep} />
            </radialGradient>
          ))}
        </defs>

        {/* Soft atmospheric halo so emblem settles naturally into any background */}
        <ellipse cx="320" cy="96" rx="270" ry="86" fill={`url(#${haloGradId})`} />

        <g filter={`url(#${dropShadowId})`}>
          {/* Flanking wings beside the connected orb arc */}
          <line x1="88" y1="50" x2="196" y2="50" stroke={`url(#${wingLeftTopGradId})`} strokeWidth="2" strokeLinecap="round" />
          <line x1="444" y1="50" x2="552" y2="50" stroke={`url(#${wingRightTopGradId})`} strokeWidth="2" strokeLinecap="round" />

          {/* Glowing connecting arc through the 5 game orbs */}
          <path
            d="M 214 50 Q 266 28 320 27 Q 374 28 426 50"
            fill="none"
            stroke={`url(#${accentGradId})`}
            strokeWidth="5.5"
            strokeLinecap="round"
            filter={`url(#${softGlowId})`}
            opacity="0.92"
          />

          {/* 5 glossy connected orbs */}
          {ORB_SPECS.map((orb) => (
            <g key={orb.key}>
              <circle
                cx={orb.cx}
                cy={orb.cy}
                r={orb.r}
                fill={`url(#${uid}-orb-${orb.key})`}
                stroke={palette.strokeDark}
                strokeWidth="3"
              />
              <ellipse
                cx={orb.cx - orb.r * 0.28}
                cy={orb.cy - orb.r * 0.3}
                rx={orb.r * 0.33}
                ry={orb.r * 0.19}
                fill="#FFFFFF"
                opacity="0.78"
                transform={`rotate(-25 ${orb.cx - orb.r * 0.28} ${orb.cy - orb.r * 0.3})`}
              />
              <path
                d={`M ${orb.cx - orb.r * 0.45} ${orb.cy + orb.r * 0.55} Q ${orb.cx} ${orb.cy + orb.r * 0.8} ${orb.cx + orb.r * 0.45} ${orb.cy + orb.r * 0.55}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.28"
              />
            </g>
          ))}

          {/* Main sculpted wordmark (extrusion + crisp contour) */}
          <text
            x={topTextX}
            y="129"
            textAnchor="middle"
            fontFamily="'Outfit', sans-serif"
            fontWeight="900"
            fontSize={topFontSize}
            letterSpacing={topLetterSpacing}
            fill={palette.strokeDark}
            stroke={palette.strokeDark}
            strokeWidth="14"
            strokeLinejoin="round"
            opacity="0.88"
          >
            {heroTopText}
          </text>
          <text
            x={topTextX}
            y="123"
            textAnchor="middle"
            fontFamily="'Outfit', sans-serif"
            fontWeight="900"
            fontSize={topFontSize}
            letterSpacing={topLetterSpacing}
            fill={`url(#${textGradId})`}
            stroke={palette.strokeDark}
            strokeWidth="11"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            {heroTopText}
          </text>

          {/* Secondary sculpted wordmark with symmetric tapered flanking bars */}
          <line x1={midWingOuterLeft} y1="162" x2={midWingInnerLeft} y2="162" stroke={`url(#${wingLeftMidGradId})`} strokeWidth="1.8" strokeLinecap="round" />
          <polygon
            points={`${midDiamondLeft - 4},162 ${midDiamondLeft},158 ${midDiamondLeft + 4},162 ${midDiamondLeft},166`}
            fill={palette.accentStart}
            opacity="0.92"
          />
          <polygon
            points={`${midDiamondRight - 4},162 ${midDiamondRight},158 ${midDiamondRight + 4},162 ${midDiamondRight},166`}
            fill={palette.accentEnd}
            opacity="0.92"
          />
          <line x1={midWingInnerRight} y1="162" x2={midWingOuterRight} y2="162" stroke={`url(#${wingRightMidGradId})`} strokeWidth="1.8" strokeLinecap="round" />

          <text
            x={subTextX}
            y="175"
            textAnchor="middle"
            fontFamily="'Outfit', sans-serif"
            fontWeight="800"
            fontSize={subFontSize}
            letterSpacing={subLetterSpacing}
            fill={`url(#${subTextGradId})`}
            stroke={palette.strokeDark}
            strokeWidth="8"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            {heroSubText}
          </text>

          {/* Bottom ornamental filament divider with central diamond */}
          <line
            x1="176"
            y1="193"
            x2="306"
            y2="193"
            stroke={`url(#${wingLeftBotGradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polygon
            points="320,187 326,193 320,199 314,193"
            fill={palette.accentMid}
            stroke={palette.strokeDark}
            strokeWidth="1.4"
          />
          <line
            x1="334"
            y1="193"
            x2="464"
            y2="193"
            stroke={`url(#${wingRightBotGradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};

export default TitleLogo;
