import { FriendRequestsRepository } from '../repository/FriendsRepository';

export class AcceptFriendRequestUseCase {
  constructor(
    private readonly repository: Pick<FriendRequestsRepository, 'accept'>,
  ) {}

  execute(uid: string) {
    return this.repository.accept(uid);
  }
}
