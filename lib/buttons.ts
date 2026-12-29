import { BackgroundTheme, getTitleLogoPalette } from './backgrounds';

export type SculptedButtonVariant =
  | 'primary'
  | 'accent'
  | 'secondary'
  | 'back'
  | 'danger'
  | 'sky'
  | 'crimson';

export interface SculptedButtonStyleTokens {
  background: string;
  borderColor: string;
  textColor: string;
  boxShadow: string;
  accentLeft: string;
  accentMid: string;
  accentRight: string;
  topSheen: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(9, 13, 31, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getSculptedButtonTokens(
  variant: SculptedButtonVariant,
  theme: BackgroundTheme | null,
  active: boolean = false
): SculptedButtonStyleTokens {
  const logo = getTitleLogoPalette(theme);
  const darkBase = logo.strokeDark;

  if (variant === 'primary') {
    return {
      background: 'linear-gradient(180deg, rgba(16, 152, 108, 0.96) 0%, rgba(10, 108, 76, 0.96) 58%, rgba(6, 74, 54, 0.98) 100%)',
      borderColor: 'rgba(110, 231, 183, 0.55)',
      textColor: '#F8FFFC',
      boxShadow: `0 12px 28px ${hexToRgba(darkBase, 0.65)}, 0 0 24px rgba(16, 185, 129, 0.22), inset 0 1px 0 rgba(236, 253, 245, 0.35), inset 0 -2px 0 rgba(4, 47, 36, 0.65)`,
      accentLeft: '#6EE7B7',
      accentMid: '#FDE68A',
      accentRight: '#6EE7B7',
      topSheen: 'rgba(236, 253, 245, 0.22)',
    };
  }

  if (variant === 'accent' || active) {
    return {
      background: `linear-gradient(180deg, rgba(217, 154, 46, 0.94) 0%, rgba(168, 107, 22, 0.95) 60%, rgba(120, 72, 14, 0.98) 100%)`,
      borderColor: 'rgba(253, 230, 138, 0.62)',
      textColor: '#FFFBEB',
      boxShadow: `0 10px 26px ${hexToRgba(darkBase, 0.62)}, 0 0 20px rgba(244, 202, 115, 0.20), inset 0 1px 0 rgba(254, 249, 195, 0.38), inset 0 -2px 0 rgba(69, 26, 3, 0.55)`,
      accentLeft: '#FDE68A',
      accentMid: '#FFFBEB',
      accentRight: '#FDE68A',
      topSheen: 'rgba(254, 249, 195, 0.24)',
    };
  }

  if (variant === 'back') {
    return {
      background: `linear-gradient(180deg, ${hexToRgba(logo.accentStart, 0.22)} 0%, ${hexToRgba(darkBase, 0.90)} 48%, ${hexToRgba(darkBase, 0.96)} 100%)`,
      borderColor: hexToRgba(logo.accentStart, 0.48),
      textColor: logo.textTop,
      boxShadow: `0 10px 26px ${hexToRgba(darkBase, 0.62)}, inset 0 1px 0 rgba(255, 255, 255, 0.14), inset 0 -2px 0 rgba(0, 0, 0, 0.45)`,
      accentLeft: logo.accentStart,
      accentMid: logo.accentMid,
      accentRight: logo.accentEnd,
      topSheen: 'rgba(255, 255, 255, 0.10)',
    };
  }

  if (variant === 'danger') {
    return {
      background: 'linear-gradient(180deg, rgba(190, 40, 68, 0.92) 0%, rgba(136, 22, 48, 0.95) 62%, rgba(92, 14, 34, 0.98) 100%)',
      borderColor: 'rgba(253, 164, 175, 0.48)',
      textColor: '#FFF1F2',
      boxShadow: `0 10px 24px ${hexToRgba(darkBase, 0.62)}, inset 0 1px 0 rgba(255, 228, 230, 0.28), inset 0 -2px 0 rgba(76, 5, 25, 0.65)`,
      accentLeft: '#FDA4AF',
      accentMid: '#FDE68A',
      accentRight: '#FDA4AF',
      topSheen: 'rgba(255, 228, 230, 0.18)',
    };
  }

  if (variant === 'sky') {
    return {
      background: 'linear-gradient(180deg, rgba(20, 126, 194, 0.94) 0%, rgba(12, 86, 145, 0.96) 62%, rgba(8, 56, 102, 0.98) 100%)',
      borderColor: 'rgba(125, 211, 252, 0.50)',
      textColor: '#F0F9FF',
      boxShadow: `0 12px 26px ${hexToRgba(darkBase, 0.65)}, inset 0 1px 0 rgba(224, 242, 254, 0.30), inset 0 -2px 0 rgba(7, 41, 77, 0.65)`,
      accentLeft: '#7DD3FC',
      accentMid: '#FDE68A',
      accentRight: '#7DD3FC',
      topSheen: 'rgba(224, 242, 254, 0.18)',
    };
  }

  if (variant === 'crimson') {
    return {
      background: 'linear-gradient(180deg, rgba(196, 36, 70, 0.94) 0%, rgba(142, 20, 48, 0.96) 62%, rgba(96, 12, 34, 0.98) 100%)',
      borderColor: 'rgba(253, 164, 175, 0.50)',
      textColor: '#FFF1F2',
      boxShadow: `0 12px 26px ${hexToRgba(darkBase, 0.65)}, inset 0 1px 0 rgba(255, 228, 230, 0.30), inset 0 -2px 0 rgba(76, 5, 25, 0.65)`,
      accentLeft: '#FDA4AF',
      accentMid: '#FDE68A',
      accentRight: '#FDA4AF',
      topSheen: 'rgba(255, 228, 230, 0.18)',
    };
  }

  // Default 'secondary': sculpted obsidian surface matching LeaderboardTable & UpdateModal
  return {
    background: `linear-gradient(180deg, ${hexToRgba(darkBase, 0.78)} 0%, ${hexToRgba(darkBase, 0.92)} 100%)`,
    borderColor: logo.rimColor,
    textColor: logo.textTop,
    boxShadow: `0 10px 26px ${hexToRgba(darkBase, 0.58)}, inset 0 1px 0 rgba(255, 253, 246, 0.10), inset 0 -2px 0 rgba(0, 0, 0, 0.42)`,
    accentLeft: logo.accentStart,
    accentMid: logo.accentMid,
    accentRight: logo.accentEnd,
    topSheen: 'rgba(255, 253, 246, 0.08)',
  };
}
