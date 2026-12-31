
import { BALL_COLORS } from './constants';

export type BallColor = typeof BALL_COLORS[number];
export type BallStyle =
  | 'default'
  | 'heart'
  | 'gemstone'
  | 'square'
  | 'custom_png'
  | 'nintendo_png'
  | 'polityk_png'
  | 'flag_png'
  | 'flag2_png'
  | 'wolf_png'
  | 'planet_png'
  | 'fruit_png'
  | 'skull_png';
export type GridSizeOption = 'smartphone' | 'medium' | 'large' | 'xlarge';

export interface Ball {
  id: string;
  color: BallColor; // UniversalBomb will also have an underlying color
  powerUpType?: 'colorBomb' | 'universalBomb';
}

export type CellState = Ball | null;
export type BoardState = CellState[][];

export interface Position {
  row: number;
  col: number;
}

export interface SelectedBallEntity extends Position {
  id: string;
  color: BallColor; // The color of the ball, even if it's a universal bomb
  powerUpType?: 'colorBomb' | 'universalBomb'; // Keep track of power-up type in selection
}

export interface HighScoreEntry {
  name: string;
  score: number;
  date: string; // Added date field
  challenge_date?: string | null; // UTC YYYY-MM-DD for daily challenge, null for normal
}

export interface ExplosionEffect {
  id: string;
  row: number;
  col: number;
}