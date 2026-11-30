import { FriendRequestsRepository } from '../repository/FriendsRepository';

export class DeclineOrCancelRequestUseCase {
  constructor(
    private readonly repository: Pick<
      FriendRequestsRepository,
      'declineOrCancel'
    >,
  ) {}

  execute(requestId: string) {
    return this.repository.declineOrCancel(requestId);
  }
}
