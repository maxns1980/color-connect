export const COMBO_MIN_CHAIN_LENGTH = 3;
export const COMBO_DURATION_MS = 4000;
export const COMBO_MAX_MULTIPLIER = 6;

export interface ComboState {
  count: number; // 0 = inactive, 1 = active "COMBO" (x1), 2+ = active "COMBO x2".."COMBO x6"
  multiplier: number; // 1..COMBO_MAX_MULTIPLIER
  remainingMs: number; // snapshot of remaining combo time
  deadlineVersion: number; // increments when timer is started or refreshed to full 4s
  bumpNonce: number; // increments when COMBO is triggered or refreshed for flash/bounce
}

export interface ComboMatchResult {
  nextState: ComboState;
  appliedMultiplier: number;
  triggeredOrRefreshed: boolean;
  displayedLevelUp: boolean;
}

export interface ComboThemeColors {
  text: string;
  stroke: string;
  glow: string;
  barStart: string;
  barEnd: string;
  particles: string[];
}

export function createInitialComboState(): ComboState {
  return {
    count: 0,
    multiplier: 1,
    remainingMs: 0,
    deadlineVersion: 0,
    bumpNonce: 0,
  };
}

/**
 * Computes the score multiplier for a given combo connection count.
 * 1st valid chain (count=1) -> x1, 2nd -> x2, 3rd -> x3, 4th -> x4, 5th -> x5, 6th+ -> x6.
 */
export function getComboMultiplierForCount(count: number): number {
  if (count <= 1) return 1;
  return Math.min(COMBO_MAX_MULTIPLIER, count);
}

/**
 * Returns true if the combo overlay text ("COMBO", "COMBO x2" .. "COMBO x6") should be visible.
 */
export function isComboOverlayVisible(state: ComboState): boolean {
  return state.count >= 1 && state.remainingMs > 0;
}

/**
 * Formats the diagonal COMBO overlay label:
 * - 1st 3+ chain -> "COMBO"
 * - 2nd+ 3+ chain -> "COMBO x2" .. "COMBO x6"
 */
export function getComboDisplayText(state: ComboState): string {
  if (state.multiplier >= 2) {
    return `COMBO x${state.multiplier}`;
  }
  return 'COMBO';
}

/**
 * Returns true if the combo timer bar should be visible (starts right after the 1st 3+ chain).
 */
export function isComboBarVisible(state: ComboState): boolean {
  return state.count >= 1 && state.remainingMs > 0;
}

/**
 * Pure transition when the player completes a chain match.
 * - Chains shorter than 3 balls never start, increment, or refresh combo, and use x1 scoring.
 * - Chains of 3+ balls start combo (count=1, x1, 4s timer) or increment it (count+1, x2..x6, reset 4s timer).
 */
export function applyComboMatch(
  state: ComboState,
  chainLength: number
): ComboMatchResult {
  if (chainLength < COMBO_MIN_CHAIN_LENGTH) {
    return {
      nextState: state,
      appliedMultiplier: 1,
      triggeredOrRefreshed: false,
      displayedLevelUp: false,
    };
  }

  const isCurrentlyActive = state.count > 0 && state.remainingMs > 0;
  const nextCount = isCurrentlyActive ? state.count + 1 : 1;
  const nextMultiplier = getComboMultiplierForCount(nextCount);
  const displayedLevelUp = nextCount >= 2;

  return {
    nextState: {
      count: nextCount,
      multiplier: nextMultiplier,
      remainingMs: COMBO_DURATION_MS,
      deadlineVersion: state.deadlineVersion + 1,
      bumpNonce: state.bumpNonce + 1,
    },
    appliedMultiplier: nextMultiplier,
    triggeredOrRefreshed: true,
    displayedLevelUp,
  };
}

/**
 * Subtracts elapsed active ms from remainingMs (used on pause or shuffle).
 * If remaining time runs out, returns an expired state.
 */
export function advanceComboRemaining(state: ComboState, elapsedMs: number): ComboState {
  if (state.count <= 0 || state.remainingMs <= 0) {
    return createInitialComboState();
  }
  const safeElapsed = Math.max(0, elapsedMs);
  const nextRemaining = state.remainingMs - safeElapsed;
  if (nextRemaining <= 0) {
    return expireComboState(state);
  }
  return {
    ...state,
    remainingMs: nextRemaining,
  };
}

/**
 * Expires combo cleanly while preserving monotonic counters so animations don't collide.
 */
export function expireComboState(state: ComboState): ComboState {
  return {
    count: 0,
    multiplier: 1,
    remainingMs: 0,
    deadlineVersion: state.deadlineVersion + 1,
    bumpNonce: state.bumpNonce,
  };
}

/**
 * Returns the visual color palette matching the current combo multiplier level.
 */
export function getComboThemeColors(multiplier: number): ComboThemeColors {
  if (multiplier >= 6) {
    return {
      text: '#FFFFFF',
      stroke: '#4A044E',
      glow: '#E879F9',
      barStart: '#FDE047',
      barEnd: '#E879F9',
      particles: ['#FFFFFF', '#FEF08A', '#F0ABFC', '#E879F9', '#38BDF8'],
    };
  }
  if (multiplier === 5) {
    return {
      text: '#FEF08A',
      stroke: '#831843',
      glow: '#F43F5E',
      barStart: '#FDE047',
      barEnd: '#F43F5E',
      particles: ['#FEF08A', '#FDE047', '#FB7185', '#F43F5E', '#FFFFFF'],
    };
  }
  if (multiplier === 4) {
    return {
      text: '#FFEDD5',
      stroke: '#7C2D12',
      glow: '#F97316',
      barStart: '#FACC15',
      barEnd: '#F97316',
      particles: ['#FFEDD5', '#FB923C', '#F97316', '#EF4444', '#FEF08A'],
    };
  }
  if (multiplier === 3) {
    return {
      text: '#FEF3C7',
      stroke: '#78350F',
      glow: '#F59E0B',
      barStart: '#FDE047',
      barEnd: '#F59E0B',
      particles: ['#FEF3C7', '#FCD34D', '#F59E0B', '#FB923C', '#FFFFFF'],
    };
  }
  if (multiplier === 2) {
    return {
      text: '#FEF9C3',
      stroke: '#713F12',
      glow: '#EAB308',
      barStart: '#FEF08A',
      barEnd: '#EAB308',
      particles: ['#FEF9C3', '#FDE047', '#FACC15', '#EAB308', '#FFFFFF'],
    };
  }
  // count === 1 (primed window before x2)
  return {
    text: '#E0F2FE',
    stroke: '#0F172A',
    glow: '#38BDF8',
    barStart: '#7DD3FC',
    barEnd: '#FDE047',
    particles: ['#E0F2FE', '#7DD3FC', '#FDE047', '#FFFFFF'],
  };
}
