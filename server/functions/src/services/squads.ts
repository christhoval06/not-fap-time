/**
 * Public squads, free of Firestore so they can be unit tested.
 *
 * A squad is an existing private, end-to-end encrypted group
 * (groups/{groupId}) whose owner chose to list it publicly:
 *   squadDirectory/{groupId}  public listing, written only by functions
 *   squadJoinRequests/{groupId}_{uid}  created by the requester (rules)
 *   groups/{groupId}/stats/summary     members-only squad stats
 * Only non-sensitive metadata is public: name, description, preset tags,
 * focus area, member count, sprint and aggregate stats (3+ members).
 */

export const FOCUS_AREAS = [
  "general", "noPorn", "digitalDetox", "fitness", "mindfulness",
  "productivity", "faith", "recovery",
] as const;
export type FocusArea = typeof FOCUS_AREAS[number];

export const SQUAD_TAGS = [
  "beginners", "veterans", "coldPlunge", "gym", "running", "reading",
  "meditation", "deepWork", "students", "fathers", "earlyRisers",
  "nightShift", "spanish", "english", "strict", "supportive",
] as const;
export type SquadTag = typeof SQUAD_TAGS[number];

export const MAX_TAGS = 5;
export const MAX_DESCRIPTION = 160;
export const SPRINT_LENGTHS = [30, 60, 90] as const;
/** Aggregate stats are hidden below this size so nobody can be singled out. */
export const MIN_MEMBERS_FOR_STATS = 3;

export interface SquadProfileInput {
  description: string;
  tags: SquadTag[];
  focusArea: FocusArea;
}

export type ProfileRejection =
  | "description"
  | "tags"
  | "focusArea";

/**
 * Validates what an owner may publish about their squad.
 * @param {unknown} raw Callable input.
 * @return {SquadProfileInput | ProfileRejection} Profile or the bad field.
 */
export function parseSquadProfile(
  raw: unknown,
): SquadProfileInput | ProfileRejection {
  const data = (raw ?? {}) as Record<string, unknown>;
  const description = typeof data.description === "string" ?
    data.description.trim().replace(/\s+/g, " ") :
    "";
  if (description.length > MAX_DESCRIPTION) return "description";

  const tags = Array.isArray(data.tags) ? data.tags : [];
  if (
    tags.length > MAX_TAGS ||
    new Set(tags).size !== tags.length ||
    !tags.every((tag) => (SQUAD_TAGS as readonly unknown[]).includes(tag))
  ) {
    return "tags";
  }
  if (!(FOCUS_AREAS as readonly unknown[]).includes(data.focusArea)) {
    return "focusArea";
  }
  return {
    description,
    tags: tags as SquadTag[],
    focusArea: data.focusArea as FocusArea,
  };
}

/**
 * Lowercase search tokens: name words (and their prefixes of 3+ letters),
 * tags and focus area. Clients query with array-contains on one token.
 * @param {string} name Squad name.
 * @param {SquadTag[]} tags Tags.
 * @param {FocusArea} focusArea Focus area.
 * @return {string[]} Unique tokens, at most 50.
 */
export function searchTokens(
  name: string,
  tags: readonly string[],
  focusArea: string,
): string[] {
  const tokens = new Set<string>();
  for (const word of name.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    for (let i = 3; i <= Math.min(word.length, 20); i++) {
      tokens.add(word.slice(0, i));
    }
  }
  for (const tag of tags) tokens.add(tag.toLowerCase());
  tokens.add(focusArea.toLowerCase());
  return [...tokens].slice(0, 50);
}

export interface Sprint {
  startDay: number;
  lengthDays: number;
}

/**
 * Validates a sprint request.
 * @param {unknown} lengthDays Requested length.
 * @param {number} utcToday Server UTC epoch day.
 * @return {Sprint | null} The sprint, starting today, or null.
 */
export function parseSprint(lengthDays: unknown, utcToday: number):
  Sprint | null {
  if (!(SPRINT_LENGTHS as readonly unknown[]).includes(lengthDays)) {
    return null;
  }
  return {startDay: utcToday, lengthDays: lengthDays as number};
}

export interface SquadStats {
  memberCount: number;
  /** Mean current streak of members, rounded to whole days. */
  avgStreak: number;
  /** Share of members with an active streak checked in today or yesterday. */
  cleanTodayPct: number;
}

interface StreakDoc {
  currentDays?: unknown;
  lastCheckInDay?: unknown;
}

/**
 * Aggregates member streaks. Hidden (null) for squads under 3 members.
 * Members without a streak doc count as 0 days and not clean today.
 * @param {(StreakDoc | undefined)[]} streaks One entry per member.
 * @param {number} utcToday Server UTC epoch day.
 * @return {SquadStats | null} Stats or null.
 */
export function computeSquadStats(
  streaks: (StreakDoc | undefined)[],
  utcToday: number,
): SquadStats | null {
  const memberCount = streaks.length;
  if (memberCount < MIN_MEMBERS_FOR_STATS) return null;
  let total = 0;
  let clean = 0;
  for (const streak of streaks) {
    const days = typeof streak?.currentDays === "number" &&
      Number.isInteger(streak.currentDays) && streak.currentDays > 0 ?
      streak.currentDays :
      0;
    total += days;
    const last = streak?.lastCheckInDay;
    // ±1 day covers every time zone's "today".
    if (days > 0 && typeof last === "number" && last >= utcToday - 1) {
      clean += 1;
    }
  }
  return {
    memberCount,
    avgStreak: Math.round(total / memberCount),
    cleanTodayPct: Math.round((clean / memberCount) * 100),
  };
}
