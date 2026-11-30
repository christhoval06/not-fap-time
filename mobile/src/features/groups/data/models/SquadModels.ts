import {
  SPRINT_LENGTHS,
  SQUAD_STATS_MINIMUM,
  SQUAD_FOCUS_AREAS,
  SQUAD_TAGS,
  SquadJoinRequest,
  SquadListing,
  SquadSprint,
  SquadStats,
} from '../../domain/entities/Squad';

type Raw = Record<string, unknown>;
const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null;
const stringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
const integer = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const number = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : undefined;

function date(value: unknown): Date | null {
  const parsed =
    isRecord(value) && typeof value.toDate === 'function'
      ? value.toDate()
      : value;
  return parsed instanceof Date && Number.isFinite(parsed.getTime())
    ? parsed
    : null;
}

export const SquadSprintModel = {
  toEntity(raw: unknown): SquadSprint | null {
    if (!isRecord(raw) || !integer(raw.startDay)) return null;
    const lengthDays = SPRINT_LENGTHS.find(length => length === raw.lengthDays);
    return lengthDays ? { startDay: raw.startDay, lengthDays } : null;
  },
};

export const SquadDirectoryModel = {
  toEntity(id: string, raw: Raw | undefined): SquadListing | null {
    if (
      !raw ||
      typeof raw.name !== 'string' ||
      typeof raw.ownerUid !== 'string' ||
      !integer(raw.memberCount)
    ) {
      return null;
    }
    const focusArea =
      SQUAD_FOCUS_AREAS.find(area => area === raw.focusArea) ?? 'general';
    const tags = stringArray(raw.tags);
    const showStats = raw.memberCount >= SQUAD_STATS_MINIMUM;
    return {
      id,
      name: raw.name,
      ownerUid: raw.ownerUid,
      description: typeof raw.description === 'string' ? raw.description : '',
      tags: SQUAD_TAGS.filter(tag => tags.includes(tag)),
      focusArea,
      memberCount: raw.memberCount,
      sprint: SquadSprintModel.toEntity(raw.sprint),
      searchTokens: stringArray(raw.searchTokens),
      avgStreak: showStats ? number(raw.avgStreak) : undefined,
      cleanTodayPct: showStats ? percentage(raw.cleanTodayPct) : undefined,
      createdAt: date(raw.createdAt),
      updatedAt: date(raw.updatedAt),
    };
  },
};

function percentage(value: unknown) {
  const parsed = number(value);
  return parsed !== undefined && parsed <= 100 ? parsed : undefined;
}

export const SquadStatsModel = {
  toEntity(raw: Raw | undefined): SquadStats | null {
    if (
      !raw ||
      !integer(raw.memberCount) ||
      raw.memberCount < SQUAD_STATS_MINIMUM
    )
      return null;
    const avgStreak = number(raw.avgStreak);
    const cleanTodayPct = percentage(raw.cleanTodayPct);
    if (avgStreak === undefined || cleanTodayPct === undefined) return null;
    return {
      memberCount: raw.memberCount,
      avgStreak,
      cleanTodayPct,
      updatedAt: date(raw.updatedAt),
    };
  },
};

export const SquadJoinRequestModel = {
  toEntity({
    groupId,
    uid,
    ownerUid,
    handle,
    createdAt,
  }: Raw): SquadJoinRequest | null {
    if (
      typeof groupId !== 'string' ||
      typeof uid !== 'string' ||
      typeof ownerUid !== 'string' ||
      typeof handle !== 'string'
    )
      return null;
    return { groupId, uid, ownerUid, handle, createdAt: date(createdAt) };
  },
};
