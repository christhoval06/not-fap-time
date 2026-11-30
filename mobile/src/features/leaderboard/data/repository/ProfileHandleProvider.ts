import { Result } from '@core/errors/AppError';
import { PublicHandleProvider } from '@features/leaderboard/domain/repository/PublicHandleProvider';
import { HandleRepository } from '@features/profile/domain/repository/HandleRepository';

/** Adapts the profile's username to the narrow view the leaderboard needs. */
export class ProfileHandleProvider implements PublicHandleProvider {
  constructor(private readonly handleRepository: HandleRepository) {}

  getMyHandle(): Promise<Result<string | null>> {
    return this.handleRepository.getMyHandle();
  }
}
