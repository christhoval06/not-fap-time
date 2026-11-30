import { Streak } from '@features/streak/domain/entities/Streak';

export interface StreakDto {
  currentDays: number;
  bestDays: number;
  lastCheckInDate: string | null;
  /**
   * The local calendar date as whole days since 1970-01-01. Firestore rules use it
   * to allow at most one check-in per day (see server/rules/firestore.rules).
   */
  lastCheckInDay: number | null;
  updatedAtMs: number;
}

const MS_PER_DAY = 86_400_000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Converts a local YYYY-MM-DD key to days since the epoch, or null if invalid. */
export function dateKeyToEpochDay(dateKey: string | null): number | null {
  const match = dateKey ? DATE_KEY_PATTERN.exec(dateKey) : null;
  if (!match) {
    return null;
  }
  const [, year, month, day] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / MS_PER_DAY;
}

export const StreakModel = {
  fromRaw(raw: Record<string, unknown> | undefined): Streak {
    if (!raw) {
      return {
        currentDays: 0,
        bestDays: 0,
        lastCheckInDate: null,
        updatedAt: new Date(),
      };
    }

    return {
      currentDays: typeof raw.currentDays === 'number' ? raw.currentDays : 0,
      bestDays: typeof raw.bestDays === 'number' ? raw.bestDays : 0,
      lastCheckInDate:
        typeof raw.lastCheckInDate === 'string' ? raw.lastCheckInDate : null,
      updatedAt:
        typeof raw.updatedAtMs === 'number'
          ? new Date(raw.updatedAtMs)
          : new Date(),
    };
  },

  toDto(entity: Streak): StreakDto {
    return {
      currentDays: entity.currentDays,
      bestDays: entity.bestDays,
      lastCheckInDate: entity.lastCheckInDate,
      lastCheckInDay: dateKeyToEpochDay(entity.lastCheckInDate),
      updatedAtMs: entity.updatedAt.getTime(),
    };
  },
};
