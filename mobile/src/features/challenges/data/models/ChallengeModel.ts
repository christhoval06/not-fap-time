import {
  Challenge,
  DAILY_HABIT_CATEGORIES,
  LocalizedText,
} from '../../domain/entities/Challenge';

function parseLocalizedText(raw: unknown): LocalizedText | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const entries = Object.entries(raw).flatMap(([locale, value]) =>
    typeof value === 'string' && value.trim() && locale.trim()
      ? [[locale.toLowerCase(), value]]
      : [],
  );
  return entries.length ? Object.fromEntries(entries) : null;
}

/** Mirrors parseChallenge() in server/functions/src/services/challenges.ts. */
const MAX_TARGET = 365;
const MAX_POINTS = 1000;
const MAX_POINTS_PER_DAY = 20;

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

export const ChallengeModel = {
  fromRaw(
    id: string,
    raw: Record<string, unknown> | undefined,
  ): Challenge | null {
    if (!raw) {
      return null;
    }
    const { type, target, points, startDay, endDay } = raw;
    const title = parseLocalizedText(raw.title);
    const description = parseLocalizedText(raw.description);
    if (
      !title ||
      !description ||
      (type !== 'checkins' && type !== 'cleanRun' && type !== 'daily') ||
      !isInteger(target) ||
      target <= 0 ||
      target > MAX_TARGET ||
      !isInteger(points) ||
      points < 0 ||
      points > MAX_POINTS ||
      !isInteger(startDay) ||
      !isInteger(endDay) ||
      endDay < startDay
    ) {
      return null;
    }
    const challenge: Omit<Challenge, 'pointsPerDay' | 'category'> = {
      id,
      title,
      description,
      type,
      target,
      points,
      startDay,
      endDay,
      active: raw.active === true,
    };
    if (type !== 'daily') {
      return { ...challenge, pointsPerDay: 0, category: null };
    }
    const { pointsPerDay } = raw;
    if (
      !isInteger(pointsPerDay) ||
      pointsPerDay < 1 ||
      pointsPerDay > MAX_POINTS_PER_DAY
    ) {
      return null;
    }
    const category = DAILY_HABIT_CATEGORIES.find(item => item === raw.category);
    return { ...challenge, pointsPerDay, category: category ?? 'other' };
  },
};
