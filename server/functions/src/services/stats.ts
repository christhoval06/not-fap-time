/**
 * Per-user stats the server derives from verified check-ins:
 *   users/{uid}/stats/summary  { monthKey, monthlyGain, recentDays, updatedAt }
 * Owner-readable only. monthKey/monthlyGain are mirrored onto the public
 * leaderboard entry (rules check the mirror); recentDays stays private and
 * powers the "reliability" (check-ins in the last 30 days) shown to the user.
 */

/** Days kept in recentDays (the reliability window). */
export const RELIABILITY_WINDOW_DAYS = 30;

export interface UserStats {
  /** "YYYY-MM" of the month monthlyGain counts, or null before any. */
  monthKey: string | null;
  /** Check-ins in monthKey. */
  monthlyGain: number;
  /** Check-in days within the reliability window, ascending. */
  recentDays: number[];
}

const isInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

/**
 * Calendar month of an epoch day. Epoch days count local calendar dates, so
 * the UTC date of day * 86400000 is exactly that local date.
 * @param {number} day Epoch day.
 * @return {string} "YYYY-MM".
 */
export function monthKeyOfDay(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 7);
}

/**
 * Parses the stats doc; anything malformed counts as empty.
 * @param {Record<string, unknown> | undefined} raw Firestore data.
 * @return {UserStats} The stats.
 */
export function parseStats(
  raw: Record<string, unknown> | undefined,
): UserStats {
  const monthKey = typeof raw?.monthKey === "string" &&
    /^\d{4}-\d{2}$/.test(raw.monthKey) ? raw.monthKey : null;
  const recentDays = Array.isArray(raw?.recentDays) ?
    (raw.recentDays as unknown[]).filter(isInt).sort((a, b) => a - b) :
    [];
  return {
    monthKey,
    monthlyGain: monthKey && isInt(raw?.monthlyGain) && raw.monthlyGain > 0 ?
      raw.monthlyGain :
      0,
    recentDays,
  };
}

/**
 * Records one check-in. Idempotent per day, so a re-delivered trigger is
 * harmless. A check-in in a new month starts that month's count at 1.
 * @param {UserStats} stats Current stats.
 * @param {number} day The check-in's epoch day.
 * @return {{next: UserStats, changed: boolean}} The new stats.
 */
export function applyCheckInToStats(
  stats: UserStats,
  day: number,
): {next: UserStats; changed: boolean} {
  if (stats.recentDays.includes(day)) return {next: stats, changed: false};
  const oldest = day - RELIABILITY_WINDOW_DAYS + 1;
  const recentDays = [...stats.recentDays, day]
    .filter((d) => d >= oldest)
    .sort((a, b) => a - b);
  const monthKey = monthKeyOfDay(day);
  // A late-delivered check-in from an older month must not reset the count.
  if (stats.monthKey !== null && monthKey < stats.monthKey) {
    return {next: {...stats, recentDays}, changed: true};
  }
  const monthlyGain = stats.monthKey === monthKey ? stats.monthlyGain + 1 : 1;
  return {next: {monthKey, monthlyGain, recentDays}, changed: true};
}
