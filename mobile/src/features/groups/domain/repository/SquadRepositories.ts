import { Result } from '@core/errors/AppError';
import {
  SquadJoinRequest,
  SquadListing,
  SquadMemberAvatar,
  SquadProfile,
  SquadSprint,
  SquadSprintLength,
  SquadStats,
} from '../entities/Squad';

export type SquadErrorKind =
  | 'description'
  | 'tags'
  | 'focusArea'
  | 'invalid'
  | 'forbidden'
  | 'missing'
  | 'missingRequest'
  | 'full'
  | 'notPublic'
  | 'unavailable';

export interface SquadError {
  kind: SquadErrorKind;
}

export type SquadResult<T> = Result<T, SquadError>;

export interface SquadDirectoryRepository {
  browse(token: string | null): Promise<SquadResult<SquadListing[]>>;
  rank(): Promise<SquadResult<SquadListing[]>>;
  listing(groupId: string): Promise<SquadResult<SquadListing | null>>;
  avatars(memberIds: string[]): Promise<SquadResult<SquadMemberAvatar[]>>;
  stats(groupId: string): Promise<SquadResult<SquadStats | null>>;
}

export interface SquadRequestsRepository {
  pending(): Promise<SquadResult<SquadJoinRequest[]>>;
  incoming(groupId: string): Promise<SquadResult<SquadJoinRequest[]>>;
  request(groupId: string, ownerUid: string): Promise<SquadResult<void>>;
  cancel(groupId: string): Promise<SquadResult<void>>;
  decline(groupId: string, uid: string): Promise<SquadResult<void>>;
  approve(groupId: string, uid: string): Promise<SquadResult<void>>;
}

export interface SquadManagementRepository {
  publish(groupId: string, profile: SquadProfile): Promise<SquadResult<void>>;
  unpublish(groupId: string): Promise<SquadResult<void>>;
  setSprint(
    groupId: string,
    lengthDays: SquadSprintLength | null,
  ): Promise<SquadResult<SquadSprint | null>>;
}
