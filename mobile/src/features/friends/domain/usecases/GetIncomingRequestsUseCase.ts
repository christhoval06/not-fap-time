import { FriendRequestsRepository } from '../repository/FriendsRepository';

export class GetIncomingRequestsUseCase {
  constructor(
    private readonly repository: Pick<FriendRequestsRepository, 'getIncoming'>,
  ) {}

  execute() {
    return this.repository.getIncoming();
  }
}
