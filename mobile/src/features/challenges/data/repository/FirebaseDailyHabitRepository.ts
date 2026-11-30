import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { DailyHabitLog } from '../../domain/entities/DailyHabitLog';
import { DailyHabitRepository } from '../../domain/repository/DailyHabitRepository';
import { DailyHabitDataSource } from '../datasources/DailyHabitDataSource';
import { PointsSummaryModel } from '../models/PointsSummaryModel';
import { translateDailyHabitError } from './translateDailyHabitError';

export class FirebaseDailyHabitRepository implements DailyHabitRepository {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly dataSource: DailyHabitDataSource,
  ) {}

  async logDone(
    challengeId: string,
    day: number,
  ): Promise<Result<DailyHabitLog>> {
    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) return auth;
    try {
      return ok(await this.dataSource.logDone(challengeId, day));
    } catch (error) {
      return err(translateDailyHabitError(error));
    }
  }

  async getHabitPointsForDay(day: number): Promise<Result<number>> {
    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) return auth;
    try {
      const raw = await this.dataSource.getDayPoints(auth.data, day);
      return ok(PointsSummaryModel.fromRaw(raw));
    } catch (error) {
      return err(
        new AppError('NETWORK_ERROR', 'Could not load habit points', error),
      );
    }
  }
}
