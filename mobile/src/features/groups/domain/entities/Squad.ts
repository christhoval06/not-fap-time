import type { PresetAvatar } from '@features/profile/domain/entities/Avatar';

export const SQUAD_AVATAR_LIMIT = 3;
export const SQUAD_CAPACITY = 50;
export const SQUAD_STATS_MINIMUM = 3;
export const SQUAD_DESCRIPTION_LIMIT = 160;
export const SQUAD_TAG_LIMIT = 5;
export const SPRINT_LENGTHS = [30, 60, 90] as const;
export const SQUAD_FOCUS_AREAS = [
  'general',
  'noPorn',
  'digitalDetox',
  'fitness',
  'mindfulness',
  'productivity',
  'faith',
  'recovery',
] as const;
export const SQUAD_TAGS = [
  'beginners',
  'veterans',
  'coldPlunge',
  'gym',
  'running',
  'reading',
  'meditation',
  'deepWork',
  'students',
  'fathers',
  'earlyRisers',
  'nightShift',
  'spanish',
  'english',
  'strict',
  'supportive',
] as const;

export type SquadTag = (typeof SQUAD_TAGS)[number];
export type SquadFocusArea = (typeof SQUAD_FOCUS_AREAS)[number];
export type SquadSprintLength = (typeof SPRINT_LENGTHS)[number];

export interface SquadSprint {
  startDay: number;
  lengthDays: SquadSprintLength;
}

export interface SquadProfile {
  description: string;
  tags: SquadTag[];
  focusArea: SquadFocusArea;
}

export interface SquadMetrics {
  avgStreak?: number;
  cleanTodayPct?: number;
}

export interface SquadStats extends Required<SquadMetrics> {
  memberCount: number;
  updatedAt: Date | null;
}

export interface SquadListing extends SquadProfile, SquadMetrics {
  id: string;
  name: string;
  ownerUid: string;
  memberCount: number;
  sprint: SquadSprint | null;
  searchTokens: string[];
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface SquadJoinRequest {
  groupId: string;
  uid: string;
  ownerUid: string;
  handle: string;
  createdAt: Date | null;
}

export interface SquadMemberAvatar {
  uid: string;
  avatar: PresetAvatar;
}
