import { FriendshipsRepository } from '../repository/FriendsRepository';

export class GetFriendIdsUseCase {
  constructor(
    private readonly repository: Pick<FriendshipsRepository, 'getFriendIds'>,
  ) {}

  execute() {
    return this.repository.getFriendIds();
  }
}
