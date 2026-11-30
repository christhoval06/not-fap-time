import { err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import {
  FriendProfilesRepository,
  FriendRequestsRepository,
  FriendshipsRepository,
} from '../../domain/repository/FriendsRepository';
import { FriendsDataSource } from '../datasources/FriendsDataSource';
import { translateFriendsError } from './translateFriendsError';

export class FirebaseFriendsRepository
  implements
    FriendRequestsRepository,
    FriendshipsRepository,
    FriendProfilesRepository
{
  constructor(
    private readonly auth: AuthRepository,
    private readonly dataSource: FriendsDataSource,
  ) {}

  getMyUid() {
    return this.auth.ensureSignedIn();
  }

  findUid(username: string) {
    return this.withUid(() => this.dataSource.findUid(username));
  }

  getIncoming() {
    return this.withUid(uid => this.dataSource.readRequests(uid, 'to'));
  }

  getOutgoing() {
    return this.withUid(uid => this.dataSource.readRequests(uid, 'from'));
  }

  send(target: string) {
    return this.withUid(uid => this.dataSource.send(uid, target));
  }

  accept(uid: string) {
    return this.withUid(() => this.dataSource.accept(uid));
  }

  declineOrCancel(requestId: string) {
    return this.withUid(() => this.dataSource.declineOrCancel(requestId));
  }

  getFriendIds() {
    return this.withUid(uid => this.dataSource.getFriendIds(uid));
  }

  remove(uid: string) {
    return this.withUid(() => this.dataSource.remove(uid));
  }

  getProfiles(uids: readonly string[]) {
    return this.withUid(() => this.dataSource.getProfiles(uids));
  }

  private async withUid<T>(
    operation: (uid: string) => Promise<T>,
  ): Promise<Result<T>> {
    const auth = await this.getMyUid();
    if (!auth.ok) {
      return auth;
    }
    try {
      return ok(await operation(auth.data));
    } catch (error) {
      return err(translateFriendsError(error));
    }
  }
}
