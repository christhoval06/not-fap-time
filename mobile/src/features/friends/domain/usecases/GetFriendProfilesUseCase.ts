import { FriendProfilesRepository } from '../repository/FriendsRepository';

export class GetFriendProfilesUseCase {
  constructor(
    private readonly repository: Pick<FriendProfilesRepository, 'getProfiles'>,
  ) {}

  execute(uids: readonly string[]) {
    return this.repository.getProfiles(uids);
  }
}
