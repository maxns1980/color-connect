import { BackgroundTheme, getTitleLogoPalette } from './backgrounds';

export type PausePhase = 'playing' | 'paused' | 'resuming';

export const RESUME_COUNTDOWN_SECONDS = 3;

export interface PauseContext {
  languageSelected: boolean;
  gameStarted: boolean;
  isGameOver: boolean;
  timeLeft: number;
}

export interface TimerContext extends PauseContext {
  pausePhase: PausePhase;
}

export function canTogglePause({
  languageSelected,
  gameStarted,
  isGameOver,
  timeLeft,
}: PauseContext): boolean {
  return languageSelected && gameStarted && !isGameOver && timeLeft > 0;
}

export function isBoardCovered(phase: PausePhase): boolean {
  return phase === 'paused' || phase === 'resuming';
}

export function isTimerActive(ctx: TimerContext): boolean {
  return canTogglePause(ctx) && ctx.pausePhase === 'playing';
}

export function shouldPauseMusic(phase: PausePhase): boolean {
  return phase === 'paused' || phase === 'resuming';
}

export function isPauseShortcutKey(key: string): boolean {
  return key === 'Escape' || key === 'p' || key === 'P';
}

export function shouldIgnorePauseKey(
  target: { tagName?: string; isContentEditable?: boolean } | null | undefined
): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function getNextPausePhaseOnShortcut(phase: PausePhase): PausePhase {
  if (phase === 'playing') return 'paused';
  if (phase === 'paused') return 'resuming';
  return 'resuming';
}

/**
 * Returns a 100% opaque CSS background (no alpha channel) matched to the
 * active board theme so the hidden ball layout cannot be seen or planned.
 */
export function getOpaquePausePanelBackground(theme: BackgroundTheme | null): string {
  if (theme) {
    return theme.fallbackGradient;
  }
  const palette = getTitleLogoPalette(null);
  return `radial-gradient(circle at 50% 25%, #1d2842 0%, ${palette.strokeDark} 72%, #050811 100%)`;
}
