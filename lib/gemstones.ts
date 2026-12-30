import { BallColor } from '../types';

export interface GemstonePalette {
  color: BallColor;
  labelEn: string;
  labelPl: string;
  stroke: string;
  table: string;
  crownLeft: string;
  crownCenter: string;
  crownRight: string;
  pavilionLeft: string;
  pavilionCenter: string;
  pavilionRight: string;
  sparkle: string;
}

export const GEMSTONE_PALETTES: Record<BallColor, GemstonePalette> = {
  yellow: {
    color: 'yellow',
    labelEn: 'Topaz',
    labelPl: 'Żółty klejnot',
    stroke: '#A16207',
    table: '#FDE047',
    crownLeft: '#FEF9C3',
    crownCenter: '#FEF08A',
    crownRight: '#FACC15',
    pavilionLeft: '#FACC15',
    pavilionCenter: '#EAB308',
    pavilionRight: '#CA8A04',
    sparkle: '#FFFFFF',
  },
  red: {
    color: 'red',
    labelEn: 'Ruby',
    labelPl: 'Czerwony klejnot',
    stroke: '#991B1B',
    table: '#F87171',
    crownLeft: '#FECACA',
    crownCenter: '#FCA5A5',
    crownRight: '#EF4444',
    pavilionLeft: '#EF4444',
    pavilionCenter: '#DC2626',
    pavilionRight: '#B91C1C',
    sparkle: '#FFF1F2',
  },
  blue: {
    color: 'blue',
    labelEn: 'Sapphire',
    labelPl: 'Niebieski klejnot',
    stroke: '#1E40AF',
    table: '#60A5FA',
    crownLeft: '#DBEAFE',
    crownCenter: '#93C5FD',
    crownRight: '#3B82F6',
    pavilionLeft: '#3B82F6',
    pavilionCenter: '#2563EB',
    pavilionRight: '#1D4ED8',
    sparkle: '#EFF6FF',
  },
  white: {
    color: 'white',
    labelEn: 'Diamond',
    labelPl: 'Biały klejnot',
    stroke: '#64748B',
    table: '#FFFFFF',
    crownLeft: '#F8FAFC',
    crownCenter: '#F1F5F9',
    crownRight: '#E2E8F0',
    pavilionLeft: '#E2E8F0',
    pavilionCenter: '#CBD5E1',
    pavilionRight: '#94A3B8',
    sparkle: '#FFFFFF',
  },
  black: {
    color: 'black',
    labelEn: 'Onyx',
    labelPl: 'Czarny klejnot',
    stroke: '#94A3B8',
    table: '#334155',
    crownLeft: '#64748B',
    crownCenter: '#475569',
    crownRight: '#1E293B',
    pavilionLeft: '#1E293B',
    pavilionCenter: '#0F172A',
    pavilionRight: '#020617',
    sparkle: '#CBD5E1',
  },
  green: {
    color: 'green',
    labelEn: 'Emerald',
    labelPl: 'Zielony klejnot',
    stroke: '#166534',
    table: '#4ADE80',
    crownLeft: '#DCFCE7',
    crownCenter: '#86EFAC',
    crownRight: '#22C55E',
    pavilionLeft: '#22C55E',
    pavilionCenter: '#16A34A',
    pavilionRight: '#15803D',
    sparkle: '#F0FDF4',
  },
};

export function getGemstonePalette(color: BallColor): GemstonePalette {
  return GEMSTONE_PALETTES[color];
}
