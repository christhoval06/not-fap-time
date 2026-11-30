import {
  LeaderboardMirrorSources,
  readLeaderboardMirrors,
} from './LeaderboardMirrors';
import { LeaderboardEntry } from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { LeaderboardStats } from '@features/leaderboard/domain/entities/LeaderboardStats';
import { PublicAvatarModel } from '@features/profile/data/models/PublicAvatarModel';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';

/** Default pseudonym for members without a username. Mirrors firestore.rules. */
export function buildAnonymousHandle(uid: string): string {
  return `Vanguard-${uid.slice(0, 4).toUpperCase()}`;
}

/** Fields written to leaderboard/{uid}; `updatedAt` is added as a server timestamp. */
export interface LeaderboardEntryDto
  extends Pick<
    LeaderboardEntry,
    'lastCheckInDay' | 'monthKey' | 'monthlyGain' | 'focusTag'
  > {
  handle: string;
  currentDays: number;
  bestDays: number;
  points: number;
}

export const LeaderboardEntryModel = {
  fromRaw(
    docId: string,
    raw: Record<string, unknown> | undefined,
    rank: number,
    currentUid: string,
  ): LeaderboardEntry {
    const handle =
      typeof raw?.handle === 'string'
        ? raw.handle
        : buildAnonymousHandle(docId);
    const currentDays =
      typeof raw?.currentDays === 'number' ? raw.currentDays : 0;
    const bestDays = typeof raw?.bestDays === 'number' ? raw.bestDays : 0;

    return {
      uid: docId,
      handle,
      currentDays,
      bestDays,
      points:
        typeof raw?.points === 'number' && Number.isFinite(raw.points)
          ? raw.points
          : 0,
      rank,
      isCurrentUser: docId === currentUid,
      avatar: PublicAvatarModel.fromRaw(raw?.avatar) ?? DEFAULT_AVATAR,
      ...readLeaderboardMirrors(
        raw?.lastCheckInDay,
        raw?.monthKey,
        raw?.monthlyGain,
        raw?.focusTag,
      ),
    };
  },

  toDto(
    uid: string,
    stats: LeaderboardStats,
    handle: string | null,
    points: number,
    sources: LeaderboardMirrorSources = {},
  ): LeaderboardEntryDto {
    return {
      handle: handle ?? buildAnonymousHandle(uid),
      currentDays: stats.currentDays,
      bestDays: stats.bestDays,
      points,
      ...readLeaderboardMirrors(
        sources.streak?.lastCheckInDay,
        sources.stats?.monthKey,
        sources.stats?.monthlyGain,
        sources.focus?.tagId,
      ),
    };
  },
};
