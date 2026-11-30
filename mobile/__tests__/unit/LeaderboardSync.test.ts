import { AppError, err, ok, Result } from '@core/errors/AppError';
import { LeaderboardEntryModel } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { LeaderboardStats } from '@features/leaderboard/domain/entities/LeaderboardStats';
import {
  LeaderboardRankingsRepository,
  LeaderboardRepository,
} from '@features/leaderboard/domain/repository/LeaderboardRepository';
import { StreakStatsProvider } from '@features/leaderboard/domain/repository/StreakStatsProvider';
import { GetLeaderboardUseCase } from '@features/leaderboard/domain/usecases/GetLeaderboardUseCase';
import { SyncMyLeaderboardEntryUseCase } from '@features/leaderboard/domain/usecases/SyncMyLeaderboardEntryUseCase';
import {
  dateKeyToEpochDay,
  StreakModel,
} from '@features/streak/data/models/StreakModel';

class FakeStatsProvider implements StreakStatsProvider {
  constructor(private readonly result: Result<LeaderboardStats>) {}
  async getMyStats(): Promise<Result<LeaderboardStats>> {
    return this.result;
  }
}

class InMemoryLeaderboardRepository
  implements LeaderboardRepository, LeaderboardRankingsRepository
{
  public published: LeaderboardStats[] = [];
  async getTopEntries(
    _limitCount?: number,
    _sortBy?: LeaderboardMetric,
    _monthKey?: string,
  ): Promise<Result<LeaderboardEntry[]>> {
    return ok([]);
  }
  async getFriendsEntries(
    _ids: readonly string[],
    _metric: LeaderboardMetric,
    _monthKey: string,
  ): Promise<Result<LeaderboardEntry[]>> {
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

describe('GetLeaderboardUseCase', () => {
  it('uses the requested global metric and supplies the local month', async () => {
    const repository = new InMemoryLeaderboardRepository();
    const read = jest.spyOn(repository, 'getTopEntries');
    const useCase = new GetLeaderboardUseCase(
      repository,
      { execute: async () => ok([]) },
      () => '2026-11',
    );

    await useCase.execute({ scope: 'global', metric: 'streak' });
    await useCase.execute({ scope: 'global', metric: 'points' });

    expect(read.mock.calls).toEqual([
      [50, 'streak', '2026-11'],
      [50, 'points', '2026-11'],
    ]);
  });

  it('reads friend IDs for friends scope and skips reads for squads', async () => {
    const repository = new InMemoryLeaderboardRepository();
    const read = jest.spyOn(repository, 'getFriendsEntries');
    const useCase = new GetLeaderboardUseCase(
      repository,
      { execute: async () => ok(['friend']) },
      () => '2026-11',
    );

    expect(
      await useCase.execute({ scope: 'squads', metric: 'streak' }),
    ).toEqual(ok([]));
    expect(
      await useCase.execute({ scope: 'friends', metric: 'monthly' }),
    ).toEqual(ok([]));
    expect(read.mock.calls).toEqual([[['friend'], 'monthly', '2026-11']]);
  });
});

describe('LeaderboardEntryModel', () => {
  it.each([
    [{}, 0],
    [{ points: '7' }, 0],
    [{ points: 7 }, 7],
  ])('parses points from %j as %s', (raw, points) => {
    expect(LeaderboardEntryModel.fromRaw('uid', raw, 1, 'uid').points).toBe(
      points,
    );
  });
});

describe('LeaderboardEntryModel.toDto', () => {
  it('writes only public fields with the pseudonymous handle', () => {
    expect(
      LeaderboardEntryModel.toDto(
        'abcd1234',
        { currentDays: 3, bestDays: 9 },
        null,
        12,
      ),
    ).toEqual({
      handle: 'Vanguard-ABCD',
      currentDays: 3,
      bestDays: 9,
      points: 12,
    });
    expect(
      LeaderboardEntryModel.toDto(
        'abcd1234',
        { currentDays: 3, bestDays: 9 },
        'Calm_Falcon',
        0,
      ).handle,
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
      StreakModel.toDto({ ...base, lastCheckInDate: '2026-11-28' })
        .lastCheckInDay,
    ).toBe(20785);
    expect(
      StreakModel.toDto({ ...base, lastCheckInDate: null }).lastCheckInDay,
    ).toBeNull();
  });
});
