import { Result } from '@core/errors/AppError';
import { Streak } from '../entities/Streak';
import { StreakRepository } from '../repository/StreakRepository';

export class GetStreakUseCase {
  constructor(private readonly repository: StreakRepository) {}

  execute(): Promise<Result<Streak>> {
    return this.repository.getStreak();
  }
}
