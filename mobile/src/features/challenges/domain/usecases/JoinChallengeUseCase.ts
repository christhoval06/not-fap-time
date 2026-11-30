import { AppError, err, Result } from '@core/errors/AppError';
import { Challenge } from '../entities/Challenge';
import { ChallengeParticipationRepository } from '../repository/ChallengeParticipationRepository';

export class JoinChallengeUseCase {
  constructor(
    private readonly repository: ChallengeParticipationRepository,
    private readonly todayUtcDay: () => number,
  ) {}

  execute(challenge: Challenge): Promise<Result<void>> {
    const today = this.todayUtcDay();
    if (today < challenge.startDay - 1 || today > challenge.endDay) {
      return Promise.resolve(
        err(
          new AppError(
            'VALIDATION_ERROR',
            'Challenge is outside its join window',
          ),
        ),
      );
    }
    return this.repository.join(challenge.id);
  }
}
