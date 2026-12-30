import { BallColor } from '../types';

export interface HeartPalette {
  color: BallColor;
  labelEn: string;
  labelPl: string;
  highlight: string;
  base: string;
  shadow: string;
  stroke: string;
  gleam: string;
}

export const HEART_PALETTES: Record<BallColor, HeartPalette> = {
  yellow: {
    color: 'yellow',
    labelEn: 'Yellow heart',
    labelPl: 'Żółte serce',
    highlight: '#FEF08A',
    base: '#FACC15',
    shadow: '#CA8A04',
    stroke: '#A16207',
    gleam: '#FFFFFF',
  },
  red: {
    color: 'red',
    labelEn: 'Red heart',
    labelPl: 'Czerwone serce',
    highlight: '#FCA5A5',
    base: '#EF4444',
    shadow: '#B91C1C',
    stroke: '#991B1B',
    gleam: '#FFF1F2',
  },
  blue: {
    color: 'blue',
    labelEn: 'Blue heart',
    labelPl: 'Niebieskie serce',
    highlight: '#93C5FD',
    base: '#3B82F6',
    shadow: '#1D4ED8',
    stroke: '#1E40AF',
    gleam: '#EFF6FF',
  },
  white: {
    color: 'white',
    labelEn: 'White heart',
    labelPl: 'Białe serce',
    highlight: '#FFFFFF',
    base: '#F1F5F9',
    shadow: '#CBD5E1',
    stroke: '#64748B',
    gleam: '#FFFFFF',
  },
  black: {
    color: 'black',
    labelEn: 'Black heart',
    labelPl: 'Czarne serce',
    highlight: '#64748B',
    base: '#1E293B',
    shadow: '#090D16',
    stroke: '#94A3B8',
    gleam: '#E2E8F0',
  },
  green: {
    color: 'green',
    labelEn: 'Green heart',
    labelPl: 'Zielone serce',
    highlight: '#86EFAC',
    base: '#22C55E',
    shadow: '#15803D',
    stroke: '#166534',
    gleam: '#F0FDF4',
  },
};

export function getHeartPalette(color: BallColor): HeartPalette {
  return HEART_PALETTES[color];
}
