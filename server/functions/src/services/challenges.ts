/**
 * Challenge engine rules, kept free of Firestore so they can be unit tested.
 *
 * Points are only awarded for what the server can verify: daily check-ins on
 * the rule-validated streak doc (users/{uid}/streaks/current). Rules allow at
 * most one check-in per calendar day, so a check-in "day" is a safe,
 * idempotent unit of progress.
 */

/**
 * checkins / cleanRun: advanced by verified daily check-ins (the trigger).
 * daily: a self-reported habit (no social media, reading, exercise...) the
 * user marks done once per day through the logDailyChallenge callable.
 */
export type ChallengeType = "checkins" | "cleanRun" | "daily";

export const DAILY_CATEGORIES = [
  "social", "screenTime", "reading", "exercise", "focus", "other",
] as const;
export type DailyCategory = typeof DAILY_CATEGORIES[number];

export interface ChallengeDef {
  type: ChallengeType;
  /** Check-ins (or habit days) needed to complete. */
  target: number;
  /** Points awarded once on completion (a bonus for daily challenges). */
  points: number;
  /** Daily challenges: points for each day marked done. 0 otherwise. */
  pointsPerDay: number;
  category: DailyCategory | null;
  /** Epoch days (local calendar days since 1970-01-01), inclusive. */
  startDay: number;
  endDay: number;
  active: boolean;
}

export type ProgressStatus = "active" | "completed";

export interface ProgressState {
  progress: number;
  status: ProgressStatus;
  /** Last check-in day counted; guards against duplicate trigger delivery. */
  lastCountedDay: number | null;
  /** When the user joined, in ms; null if unknown. */
  joinedAtMs: number | null;
}

export type StreakEvent =
  | {kind: "checkIn"; day: number}
  | {kind: "reset"};

export interface ProgressOutcome {
  next: ProgressState;
  changed: boolean;
  /** Points to award now (0 unless this event completed the challenge). */
  award: number;
}

/** Upper bounds that keep a bad admin write from minting huge scores. */
export const MAX_CHALLENGE_TARGET = 365;
export const MAX_CHALLENGE_POINTS = 1000;
export const MAX_POINTS_PER_DAY = 20;
/**
 * Most points all self-reported habits together can earn in one day, so
 * stacking many habit challenges cannot outrun verified progress.
 */
export const DAILY_HABIT_POINTS_CAP = 40;

const isInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

/**
 * Parses a challenges/{id} doc. Returns null for malformed docs.
 * @param {Record<string, unknown> | undefined} raw Firestore data.
 * @return {ChallengeDef | null} The challenge, or null.
 */
export function parseChallenge(
  raw: Record<string, unknown> | undefined,
): ChallengeDef | null {
  if (!raw) return null;
  const {type, target, points, startDay, endDay, active} = raw;
  if (type !== "checkins" && type !== "cleanRun" && type !== "daily") {
    return null;
  }
  if (!isInt(target) || target < 1 || target > MAX_CHALLENGE_TARGET) {
    return null;
  }
  if (!isInt(points) || points < 0 || points > MAX_CHALLENGE_POINTS) {
    return null;
  }
  if (!isInt(startDay) || !isInt(endDay) || endDay < startDay) return null;

  let pointsPerDay = 0;
  let category: DailyCategory | null = null;
  if (type === "daily") {
    if (
      !isInt(raw.pointsPerDay) ||
      raw.pointsPerDay < 1 ||
      raw.pointsPerDay > MAX_POINTS_PER_DAY
    ) {
      return null;
    }
    pointsPerDay = raw.pointsPerDay;
    category = (DAILY_CATEGORIES as readonly unknown[]).includes(raw.category) ?
      raw.category as DailyCategory :
      "other";
  }
  return {
    type, target, points, pointsPerDay, category, startDay, endDay,
    active: active === true,
  };
}

/**
 * Parses a users/{uid}/challengeProgress/{id} doc. A freshly joined doc only
 * holds joinedAt, which means progress 0 and status active.
 * @param {Record<string, unknown> | undefined} raw Firestore data.
 * @return {ProgressState} The progress state.
 */
export function parseProgress(
  raw: Record<string, unknown> | undefined,
): ProgressState {
  const joinedAt = raw?.joinedAt as {toMillis?: () => number} | undefined;
  return {
    progress: isInt(raw?.progress) && raw.progress > 0 ? raw.progress : 0,
    status: raw?.status === "completed" ? "completed" : "active",
    lastCountedDay: isInt(raw?.lastCountedDay) ? raw.lastCountedDay : null,
    joinedAtMs: typeof joinedAt?.toMillis === "function" ?
      joinedAt.toMillis() :
      null,
  };
}

interface StreakDoc {
  currentDays?: unknown;
  lastCheckInDay?: unknown;
}

/**
 * Works out what a write to the streak doc means. Rules already reject
 * anything other than a +1 check-in on a later day or a reset to zero.
 * @param {StreakDoc | undefined} before Data before the write.
 * @param {StreakDoc | undefined} after Data after the write.
 * @return {StreakEvent | null} The event, or null when nothing counts.
 */
export function classifyStreakChange(
  before: StreakDoc | undefined,
  after: StreakDoc | undefined,
): StreakEvent | null {
  if (!after) return null;
  const beforeDays = isInt(before?.currentDays) ? before.currentDays : 0;
  const afterDays = isInt(after.currentDays) ? after.currentDays : 0;
  const beforeDay = isInt(before?.lastCheckInDay) ?
    before.lastCheckInDay :
    null;
  const afterDay = isInt(after.lastCheckInDay) ? after.lastCheckInDay : null;

  if (
    afterDays === beforeDays + 1 &&
    afterDay !== null &&
    (beforeDay === null || afterDay > beforeDay)
  ) {
    return {kind: "checkIn", day: afterDay};
  }
  if (afterDays === 0 && beforeDays > 0) {
    return {kind: "reset"};
  }
  return null;
}

/**
 * Applies one streak event to one challenge's progress.
 * @param {ProgressState} state Current progress.
 * @param {ChallengeDef} challenge The challenge definition.
 * @param {StreakEvent} event What happened to the streak.
 * @param {number} eventTimeMs When it happened.
 * @return {ProgressOutcome} The next state and any points earned.
 */
export function applyStreakEvent(
  state: ProgressState,
  challenge: ChallengeDef,
  event: StreakEvent,
  eventTimeMs: number,
): ProgressOutcome {
  const unchanged: ProgressOutcome = {next: state, changed: false, award: 0};
  // Habit challenges are self-reported through the callable, not the streak.
  if (challenge.type === "daily") return unchanged;
  if (state.status === "completed") return unchanged;
  // Only what happens after joining counts.
  if (state.joinedAtMs !== null && eventTimeMs < state.joinedAtMs) {
    return unchanged;
  }

  if (event.kind === "reset") {
    if (challenge.type !== "cleanRun" || state.progress === 0) {
      return unchanged;
    }
    return {next: {...state, progress: 0}, changed: true, award: 0};
  }

  if (!challenge.active) return unchanged;
  if (event.day < challenge.startDay || event.day > challenge.endDay) {
    return unchanged;
  }
  if (state.lastCountedDay !== null && event.day <= state.lastCountedDay) {
    return unchanged;
  }

  const progress = state.progress + 1;
  const completed = progress >= challenge.target;
  return {
    next: {
      ...state,
      progress,
      lastCountedDay: event.day,
      status: completed ? "completed" : "active",
    },
    changed: true,
    award: completed ? challenge.points : 0,
  };
}

export type DailyLogRejection =
  | "not-daily"
  | "inactive"
  | "out-of-window"
  | "completed"
  | "already-logged"
  | "daily-cap";

export interface DailyLogOutcome {
  next: ProgressState;
  /** Points for today, already trimmed to the daily cap. */
  award: number;
  /** Completion bonus, when this day reached the target. */
  bonus: number;
}

/**
 * Marks a daily habit challenge done for one day.
 * @param {ProgressState} state Current progress (the user has joined).
 * @param {ChallengeDef} challenge The challenge definition.
 * @param {number} day The user's local epoch day being claimed.
 * @param {number} utcToday The server's current UTC epoch day.
 * @param {boolean} claimedToday Whether this challenge was already claimed
 *   for `day` (survives leaving and rejoining).
 * @param {number} habitPointsToday Habit points already earned on `day`.
 * @return {DailyLogOutcome | DailyLogRejection} The outcome or why not.
 */
export function applyDailyLog(
  state: ProgressState,
  challenge: ChallengeDef,
  day: number,
  utcToday: number,
  claimedToday: boolean,
  habitPointsToday: number,
): DailyLogOutcome | DailyLogRejection {
  if (challenge.type !== "daily") return "not-daily";
  if (!challenge.active) return "inactive";
  // Only "today" in some time zone (UTC-12..UTC+14): no backfilling.
  if (
    !isInt(day) ||
    Math.abs(day - utcToday) > 1 ||
    day < challenge.startDay ||
    day > challenge.endDay
  ) {
    return "out-of-window";
  }
  if (state.status === "completed") return "completed";
  if (
    claimedToday ||
    (state.lastCountedDay !== null && day <= state.lastCountedDay)
  ) {
    return "already-logged";
  }
  const remaining = DAILY_HABIT_POINTS_CAP - habitPointsToday;
  if (remaining <= 0) return "daily-cap";

  const progress = state.progress + 1;
  const completed = progress >= challenge.target;
  return {
    next: {
      ...state,
      progress,
      lastCountedDay: day,
      status: completed ? "completed" : "active",
    },
    award: Math.min(challenge.pointsPerDay, remaining),
    bonus: completed ? challenge.points : 0,
  };
}
