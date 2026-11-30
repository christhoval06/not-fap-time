import { ok, Result } from '@core/errors/AppError';
import { Streak } from '@features/streak/domain/entities/Streak';
import { StreakRepository } from '@features/streak/domain/repository/StreakRepository';
import { CheckInTodayUseCase } from '@features/streak/domain/usecases/CheckInTodayUseCase';
import { ResetStreakUseCase } from '@features/streak/domain/usecases/ResetStreakUseCase';

class InMemoryStreakRepository implements StreakRepository {
  public logs: Array<{ dateKey: string; status: 'clean' | 'reset' }> = [];
  private state: Streak = {
    currentDays: 0,
    bestDays: 0,
    lastCheckInDate: null,
    updatedAt: new Date(0),
  };

  async getStreak(): Promise<Result<Streak>> {
    return ok(this.state);
  }

  async saveStreak(
    streak: Streak,
    logType: 'clean' | 'reset',
    dateKey: string,
  ): Promise<Result<Streak>> {
    this.state = streak;
    this.logs.push({ dateKey, status: logType });
    return ok(this.state);
  }
}

describe('Streak UseCases', () => {
  it('increments streak once per day and updates bestDays', async () => {
    const repo = new InMemoryStreakRepository();
    const checkIn = new CheckInTodayUseCase(repo);
    const day1 = new Date('2026-04-01T10:00:00Z');

    const first = await checkIn.execute(day1);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.data.currentDays).toBe(1);
      expect(first.data.bestDays).toBe(1);
    }

    // Checking in again on the same day should be idempotent
    const duplicate = await checkIn.execute(day1);
    expect(duplicate.ok).toBe(true);
    if (duplicate.ok) {
      expect(duplicate.data.currentDays).toBe(1);
    }
    expect(repo.logs).toHaveLength(1);
  });

  it('resets currentDays to 0 while preserving bestDays', async () => {
    const repo = new InMemoryStreakRepository();
    const checkIn = new CheckInTodayUseCase(repo);
    const reset = new ResetStreakUseCase(repo);

    await checkIn.execute(new Date('2026-04-01T10:00:00Z'));
    await checkIn.execute(new Date('2026-04-02T10:00:00Z'));

    const res = await reset.execute(new Date('2026-04-03T10:00:00Z'));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.currentDays).toBe(0);
      expect(res.data.bestDays).toBe(2);
      expect(res.data.lastCheckInDate).toBeNull();
    }
    expect(repo.logs[2]).toEqual({ dateKey: '2026-04-03', status: 'reset' });
  });
});
