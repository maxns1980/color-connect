export const RESTART_CONFIRM_WINDOW_MS = 3000;

export type RestartPressResult = 'armed' | 'confirmed';

export function isRestartShortcutKey(key: string): boolean {
  return key === 'r' || key === 'R';
}

export function shouldIgnoreRestartKey(
  target: { tagName?: string; isContentEditable?: boolean } | null | undefined
): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export interface RestartConfirmation {
  press: (nowMs: number) => RestartPressResult;
  isArmed: (nowMs: number) => boolean;
  reset: () => void;
}

/**
 * Two-step restart confirmation state machine:
 * - First press arms the confirmation for `windowMs` (default 3000 ms) and returns 'armed'.
 * - Second press strictly within `windowMs` resets state and returns 'confirmed'.
 * - After `windowMs` elapses, the next press requires confirmation again ('armed').
 */
export function createRestartConfirmation(
  windowMs: number = RESTART_CONFIRM_WINDOW_MS
): RestartConfirmation {
  let armedAtMs: number | null = null;

  const isCurrentlyArmed = (nowMs: number): boolean => {
    if (armedAtMs === null) return false;
    return nowMs - armedAtMs >= 0 && nowMs - armedAtMs < windowMs;
  };

  return {
    press(nowMs: number): RestartPressResult {
      if (isCurrentlyArmed(nowMs)) {
        armedAtMs = null;
        return 'confirmed';
      }
      armedAtMs = nowMs;
      return 'armed';
    },
    isArmed(nowMs: number): boolean {
      return isCurrentlyArmed(nowMs);
    },
    reset() {
      armedAtMs = null;
    },
  };
}
