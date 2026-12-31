/**
 * Pure date helpers for the seasonal New Year's fireworks overlay and 2027 banner.
 * Uses the player's local calendar clock so effects appear strictly from
 * December 31, 2026 through January 5, 2027 inclusive and disappear afterward.
 */
export const NEW_YEAR_START_KEY = 20261231;
export const NEW_YEAR_END_KEY = 20270105;

export function isNewYearFireworksDate(date: Date = new Date()): boolean {
  const dateKey =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return dateKey >= NEW_YEAR_START_KEY && dateKey <= NEW_YEAR_END_KEY;
}

/**
 * Returns milliseconds until the next local midnight (+250ms buffer so the
 * rollover check reliably observes the new calendar day).
 */
export function msUntilNextLocalMidnight(date: Date = new Date()): number {
  const nextMidnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
    0,
    0,
    0,
    250
  );
  return Math.max(1000, nextMidnight.getTime() - date.getTime());
}
