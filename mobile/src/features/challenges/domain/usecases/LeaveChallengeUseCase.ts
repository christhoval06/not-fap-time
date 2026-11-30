import { Result } from '@core/errors/AppError';
import { ChallengeParticipationRepository } from '../repository/ChallengeParticipationRepository';

export class LeaveChallengeUseCase {
  constructor(private readonly repository: ChallengeParticipationRepository) {}

  execute(id: string): Promise<Result<void>> {
    return this.repository.leave(id);
  }
}
