import { Result } from '@core/errors/AppError';
import { FriendProfile, FriendRequest } from '../entities/Friend';

export interface FriendRequestsRepository {
  getMyUid(): Promise<Result<string>>;
  findUid(username: string): Promise<Result<string | null>>;
  getIncoming(): Promise<Result<FriendRequest[]>>;
  getOutgoing(): Promise<Result<FriendRequest[]>>;
  send(uid: string): Promise<Result<void>>;
  accept(uid: string): Promise<Result<void>>;
  declineOrCancel(requestId: string): Promise<Result<void>>;
}

export interface FriendshipsRepository {
  getFriendIds(): Promise<Result<string[]>>;
  remove(uid: string): Promise<Result<void>>;
}

export interface FriendProfilesRepository {
  getProfiles(uids: readonly string[]): Promise<Result<FriendProfile[]>>;
}
