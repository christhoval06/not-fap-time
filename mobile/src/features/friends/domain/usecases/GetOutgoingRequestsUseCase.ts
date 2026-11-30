import { FriendRequestsRepository } from '../repository/FriendsRepository';

export class GetOutgoingRequestsUseCase {
  constructor(
    private readonly repository: Pick<FriendRequestsRepository, 'getOutgoing'>,
  ) {}

  execute() {
    return this.repository.getOutgoing();
  }
}
