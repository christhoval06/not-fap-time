import { FocusTagRepository } from '../repository/LeaderboardRepository';

export class GetFocusTagUseCase {
  constructor(private readonly repository: FocusTagRepository) {}

  execute() {
    return this.repository.getMyFocusTag();
  }
}
