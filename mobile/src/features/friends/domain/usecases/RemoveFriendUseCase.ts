import { FriendshipsRepository } from '../repository/FriendsRepository';

export class RemoveFriendUseCase {
  constructor(
    private readonly repository: Pick<FriendshipsRepository, 'remove'>,
  ) {}

  execute(uid: string) {
    return this.repository.remove(uid);
  }
}
