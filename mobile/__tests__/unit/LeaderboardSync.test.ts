import { AppError, err, ok, Result } from '@core/errors/AppError';
import { LeaderboardEntryModel } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import { LeaderboardEntry } from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { LeaderboardStats } from '@features/leaderboard/domain/entities/LeaderboardStats';
import { LeaderboardRepository } from '@features/leaderboard/domain/repository/LeaderboardRepository';
import { StreakStatsProvider } from '@features/leaderboard/domain/repository/StreakStatsProvider';
import { SyncMyLeaderboardEntryUseCase } from '@features/leaderboard/domain/usecases/SyncMyLeaderboardEntryUseCase';
import { dateKeyToEpochDay, StreakModel } from '@features/streak/data/models/StreakModel';

class FakeStatsProvider implements StreakStatsProvider {
  constructor(private readonly result: Result<LeaderboardStats>) {}
  async getMyStats(): Promise<Result<LeaderboardStats>> {
    return this.result;
  }
}

class InMemoryLeaderboardRepository implements LeaderboardRepository {
  public published: LeaderboardStats[] = [];
  async getTopEntries(): Promise<Result<LeaderboardEntry[]>> {
    return ok([]);
  }
  public handles: Array<string | null> = [];
  async publishMyEntry(
    stats: LeaderboardStats,
    handle: string | null,
  ): Promise<Result<void>> {
    this.published.push(stats);
    this.handles.push(handle);
    return ok(undefined);
  }
}

describe('SyncMyLeaderboardEntryUseCase', () => {
  it('publishes the saved streak numbers', async () => {
    const repo = new InMemoryLeaderboardRepository();
    const useCase = new SyncMyLeaderboardEntryUseCase(
      new FakeStatsProvider(ok({ currentDays: 12, bestDays: 30 })),
      { getMyHandle: async () => ok('Calm_Falcon') },
      repo,
    );

    const result = await useCase.execute();

    expect(result.ok).toBe(true);
    expect(repo.published).toEqual([{ currentDays: 12, bestDays: 30 }]);
    expect(repo.handles).toEqual(['Calm_Falcon']);
  });

  it('publishes supplied streak stats without reading the streak again', async () => {
    const repo = new InMemoryLeaderboardRepository();
    const statsProvider = new FakeStatsProvider(
      ok({ currentDays: 12, bestDays: 30 }),
    );
    const read = jest.spyOn(statsProvider, 'getMyStats');
    const useCase = new SyncMyLeaderboardEntryUseCase(
      statsProvider,
      { getMyHandle: async () => ok('Calm_Falcon') },
      repo,
    );

    expect(await useCase.execute({ currentDays: 0, bestDays: 30 })).toEqual(
      ok(undefined),
    );
    expect(repo.published).toEqual([{ currentDays: 0, bestDays: 30 }]);
    expect(read).not.toHaveBeenCalled();
  });

  it('does not publish when the streak cannot be read', async () => {
    const repo = new InMemoryLeaderboardRepository();
    const useCase = new SyncMyLeaderboardEntryUseCase(
      new FakeStatsProvider(err(new AppError('NETWORK_ERROR', 'offline'))),
      { getMyHandle: async () => ok(null) },
      repo,
    );

    const result = await useCase.execute();

    expect(result.ok).toBe(false);
    expect(repo.published).toHaveLength(0);
  });
});

describe('LeaderboardEntryModel.toDto', () => {
  it('writes only public fields with the pseudonymous handle', () => {
    expect(
      LeaderboardEntryModel.toDto('abcd1234', { currentDays: 3, bestDays: 9 }, null),
    ).toEqual({ handle: 'Vanguard-ABCD', currentDays: 3, bestDays: 9 });
    expect(
      LeaderboardEntryModel.toDto('abcd1234', { currentDays: 3, bestDays: 9 }, 'Calm_Falcon')
        .handle,
    ).toBe('Calm_Falcon');
  });
});

describe('StreakModel day number', () => {
  it('converts a local date key to whole days since the epoch', () => {
    expect(dateKeyToEpochDay('1970-01-01')).toBe(0);
    expect(dateKeyToEpochDay('1970-01-02')).toBe(1);
    expect(dateKeyToEpochDay('2026-11-28')).toBe(20785);
  });

  it('returns null for missing or malformed keys', () => {
    expect(dateKeyToEpochDay(null)).toBeNull();
    expect(dateKeyToEpochDay('2026-1-5')).toBeNull();
  });

  it('includes lastCheckInDay in the DTO, null after a reset', () => {
    const base = { currentDays: 0, bestDays: 4, updatedAt: new Date(0) };
    expect(
      StreakModel.toDto({ ...base, lastCheckInDate: '2026-11-28' }).lastCheckInDay,
    ).toBe(20785);
    expect(
      StreakModel.toDto({ ...base, lastCheckInDate: null }).lastCheckInDay,
    ).toBeNull();
  });
});
