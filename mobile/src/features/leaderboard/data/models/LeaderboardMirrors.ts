import { isFocusTag } from '../../domain/entities/FocusTag';
import type { LeaderboardEntry } from '../../domain/entities/LeaderboardEntry';

type Raw = Record<string, unknown>;
type Mirrors = Pick<
  LeaderboardEntry,
  'lastCheckInDay' | 'monthKey' | 'monthlyGain' | 'focusTag'
>;

export interface LeaderboardMirrorSources {
  streak?: Raw;
  stats?: Raw;
  focus?: Raw;
}

export function readLeaderboardMirrors(
  lastCheckInDay: unknown,
  monthKey: unknown,
  monthlyGain: unknown,
  focusTag: unknown,
): Mirrors {
  return {
    ...(lastCheckInDay === null ||
    (typeof lastCheckInDay === 'number' && Number.isInteger(lastCheckInDay))
      ? { lastCheckInDay }
      : {}),
    ...(typeof monthKey === 'string' &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey) &&
    typeof monthlyGain === 'number' &&
    Number.isFinite(monthlyGain)
      ? { monthKey, monthlyGain }
      : {}),
    ...(isFocusTag(focusTag) ? { focusTag } : {}),
  };
}
