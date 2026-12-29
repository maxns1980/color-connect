import { BackgroundTheme, getTitleLogoPalette, TitleLogoPalette } from './backgrounds';

export type RankTier = 'gold' | 'silver' | 'bronze' | 'standard';

export interface RankOrbSpec {
  tier: Exclude<RankTier, 'standard'>;
  hi: string;
  mid: string;
  deep: string;
  stroke: string;
  labelColor: string;
  glowColor: string;
}

export interface LeaderboardChromePalette {
  logo: TitleLogoPalette;
  panelBg: string;
  panelShadow: string;
  headerText: string;
  dividerGradient: string;
  rowHoverBg: string;
  podiumRowBg: Record<Exclude<RankTier, 'standard'>, string>;
  podiumBorder: Record<Exclude<RankTier, 'standard'>, string>;
  scoreText: Record<RankTier, string>;
  nameText: string;
  dateText: string;
  standardRankText: string;
  buttonBg: string;
  buttonHoverBg: string;
  buttonBorder: string;
  buttonText: string;
}

export function getRankTier(rank: number): RankTier {
  if (rank === 1) return 'gold';
  if (rank === 2) return 'silver';
  if (rank === 3) return 'bronze';
  return 'standard';
}

export function formatLeaderboardScore(score: number, language: 'en' | 'pl'): string {
  const safe = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  const separator = language === 'pl' ? '\u00A0' : ',';
  return String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export function getRankOrbSpec(rank: number, strokeDark: string): RankOrbSpec | null {
  const tier = getRankTier(rank);
  if (tier === 'gold') {
    return {
      tier: 'gold',
      hi: '#FEF9C3',
      mid: '#F4CA73',
      deep: '#A16207',
      stroke: strokeDark,
      labelColor: '#291502',
      glowColor: 'rgba(244, 202, 115, 0.38)',
    };
  }
  if (tier === 'silver') {
    return {
      tier: 'silver',
      hi: '#FFFFFF',
      mid: '#CBD5E1',
      deep: '#475569',
      stroke: strokeDark,
      labelColor: '#0F172A',
      glowColor: 'rgba(226, 232, 240, 0.28)',
    };
  }
  if (tier === 'bronze') {
    return {
      tier: 'bronze',
      hi: '#FED7AA',
      mid: '#D98A54',
      deep: '#7C2D12',
      stroke: strokeDark,
      labelColor: '#2B0D03',
      glowColor: 'rgba(217, 138, 84, 0.28)',
    };
  }
  return null;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(9, 13, 31, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getLeaderboardChromePalette(theme: BackgroundTheme | null): LeaderboardChromePalette {
  const logo = getTitleLogoPalette(theme);
  const panelBg = `linear-gradient(180deg, ${hexToRgba(logo.strokeDark, 0.78)} 0%, ${hexToRgba(logo.strokeDark, 0.88)} 100%)`;

  return {
    logo,
    panelBg,
    panelShadow: `0 24px 60px ${hexToRgba(logo.strokeDark, 0.78)}, 0 0 42px ${hexToRgba(logo.accentMid, 0.08)}, inset 0 1px 0 rgba(255, 253, 246, 0.07)`,
    headerText: hexToRgba(logo.subTextFill, 0.72),
    dividerGradient: `linear-gradient(90deg, transparent 0%, ${hexToRgba(logo.accentStart, 0.35)} 20%, ${hexToRgba(logo.accentMid, 0.55)} 50%, ${hexToRgba(logo.accentEnd, 0.35)} 80%, transparent 100%)`,
    rowHoverBg: 'rgba(255, 253, 246, 0.045)',
    podiumRowBg: {
      gold: `linear-gradient(90deg, rgba(244, 202, 115, 0.16) 0%, rgba(244, 202, 115, 0.06) 55%, rgba(244, 202, 115, 0.02) 100%)`,
      silver: `linear-gradient(90deg, rgba(203, 213, 225, 0.12) 0%, rgba(203, 213, 225, 0.04) 55%, rgba(203, 213, 225, 0.015) 100%)`,
      bronze: `linear-gradient(90deg, rgba(217, 138, 84, 0.12) 0%, rgba(217, 138, 84, 0.04) 55%, rgba(217, 138, 84, 0.015) 100%)`,
    },
    podiumBorder: {
      gold: 'rgba(244, 202, 115, 0.32)',
      silver: 'rgba(203, 213, 225, 0.22)',
      bronze: 'rgba(217, 138, 84, 0.24)',
    },
    scoreText: {
      gold: '#FDE68A',
      silver: '#F1F5F9',
      bronze: '#FDBA74',
      standard: logo.subTextFill,
    },
    nameText: logo.textTop,
    dateText: hexToRgba(logo.textTop, 0.56),
    standardRankText: hexToRgba(logo.textTop, 0.62),
    buttonBg: `linear-gradient(180deg, ${hexToRgba(logo.strokeDark, 0.82)} 0%, ${hexToRgba(logo.strokeDark, 0.94)} 100%)`,
    buttonHoverBg: `linear-gradient(180deg, ${hexToRgba(logo.accentMid, 0.20)} 0%, ${hexToRgba(logo.strokeDark, 0.92)} 100%)`,
    buttonBorder: logo.rimColor,
    buttonText: logo.textTop,
  };
}
