import { ok, Result } from '@core/errors/AppError';
import { CheckInStatusProvider } from '@features/reminders/domain/repository/CheckInStatusProvider';
import { StreakRepository } from '@features/streak/domain/repository/StreakRepository';

/** Adapts the streak repository to the narrow view reminders need. */
export class StreakCheckInStatusProvider implements CheckInStatusProvider {
  constructor(private readonly streakRepository: StreakRepository) {}

  async getLastCheckInDate(): Promise<Result<string | null>> {
    const result = await this.streakRepository.getStreak();
    return result.ok ? ok(result.data.lastCheckInDate) : result;
  }
}
