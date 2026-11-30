export type DailyQuoteId =
  | 'discipline'
  | 'urgePasses'
  | 'oneDay'
  | 'slipNotFall'
  | 'smallWins'
  | 'chooseFuture'
  | 'quietMind';

/** Order matters: the quote for a date is picked by position in this list. */
export const DAILY_QUOTE_IDS: readonly DailyQuoteId[] = [
  'discipline',
  'urgePasses',
  'oneDay',
  'slipNotFall',
  'smallWins',
  'chooseFuture',
  'quietMind',
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * One quote per local calendar day: stable all day, different tomorrow.
 * Uses the local date (not UTC) so the quote changes at the user's midnight.
 */
export function pickDailyQuote(
  now: Date = new Date(),
  ids: readonly DailyQuoteId[] = DAILY_QUOTE_IDS,
): DailyQuoteId {
  const localDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dayIndex = Math.floor(localDay / MS_PER_DAY);
  return ids[((dayIndex % ids.length) + ids.length) % ids.length];
}
