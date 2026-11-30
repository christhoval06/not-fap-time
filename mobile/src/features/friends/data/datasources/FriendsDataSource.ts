import { FriendProfile, FriendRequest } from '../../domain/entities/Friend';

export interface FriendsDataSource {
  findUid(username: string): Promise<string | null>;
  readRequests(uid: string, direction: 'from' | 'to'): Promise<FriendRequest[]>;
  send(uid: string, target: string): Promise<void>;
  accept(uid: string): Promise<void>;
  declineOrCancel(requestId: string): Promise<void>;
  getFriendIds(uid: string): Promise<string[]>;
  remove(uid: string): Promise<void>;
  getProfiles(uids: readonly string[]): Promise<FriendProfile[]>;
}
