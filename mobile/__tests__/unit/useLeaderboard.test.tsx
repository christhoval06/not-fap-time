import React, { useEffect } from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { container } from '@core/di/container';
import { ok } from '@core/errors/AppError';
import { LeaderboardEntryModel } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { useLeaderboard } from '@features/leaderboard/presentation/hooks/useLeaderboard';

jest.mock('@core/di/container', () => ({
  container: {
    friends: {
      getFriendIds: { execute: async () => ({ ok: true, data: [] }) },
    },
    leaderboard: {
      syncMyEntry: { execute: jest.fn() },
      getTopEntries: { execute: jest.fn() },
      getMyStanding: {
        execute: jest.fn().mockResolvedValue({ ok: true, data: null }),
      },
      todayLocalEpochDay: () => 20000,
      currentMonthKey: () => '2026-11',
    },
  },
}));

function FocusedLeaderboard({ focused }: { focused: boolean }) {
  const { silentRefresh } = useLeaderboard();
  useEffect(() => {
    if (focused) {
      void silentRefresh();
    }
  }, [focused, silentRefresh]);
  return null;
}

it('queries rankings once on first focus and again when returning to the tab', async () => {
  const sync = jest.mocked(container.leaderboard.syncMyEntry.execute);
  const readRankings = jest.mocked(container.leaderboard.getTopEntries.execute);
  sync.mockResolvedValue(ok(undefined));
  readRankings.mockResolvedValue(ok([]));

  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<FocusedLeaderboard focused />);
  });

  try {
    expect(readRankings).toHaveBeenCalledTimes(1);

    await act(async () => {
      renderer.update(<FocusedLeaderboard focused={false} />);
    });
    await act(async () => {
      renderer.update(<FocusedLeaderboard focused />);
    });
    expect(readRankings).toHaveBeenCalledTimes(2);
    expect(sync).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => renderer.unmount());
  }
});

it('keeps points rankings when an earlier streak request finishes late', async () => {
  const sync = jest.mocked(container.leaderboard.syncMyEntry.execute);
  const readRankings = jest.mocked(container.leaderboard.getTopEntries.execute);
  sync.mockReset().mockResolvedValue(ok(undefined));
  readRankings.mockReset();
  const streakEntry = LeaderboardEntryModel.fromRaw(
    'streak-user',
    { currentDays: 20 },
    1,
    'me',
  );
  const pointsEntry = LeaderboardEntryModel.fromRaw(
    'points-user',
    { points: 50 },
    1,
    'me',
  );
  let finishStreakRead!: () => void;
  readRankings.mockImplementation(async ({ metric }) =>
    metric === 'points'
      ? ok([pointsEntry])
      : new Promise(resolve => {
          finishStreakRead = () => resolve(ok([streakEntry]));
        }),
  );
  let displayedEntries: LeaderboardEntry[] = [];
  function Rankings({ metric }: { metric: LeaderboardMetric }) {
    const { entries } = useLeaderboard(metric);
    useEffect(() => {
      displayedEntries = entries;
    }, [entries]);
    return null;
  }

  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<Rankings metric="streak" />);
  });
  try {
    await act(async () => {
      renderer.update(<Rankings metric="points" />);
    });
    expect(displayedEntries).toEqual([pointsEntry]);

    await act(async () => {
      finishStreakRead();
    });
    expect(displayedEntries).toEqual([pointsEntry]);
    expect(readRankings.mock.calls).toEqual([
      [{ scope: 'global', metric: 'streak' }],
      [{ scope: 'global', metric: 'points' }],
    ]);
  } finally {
    await act(async () => renderer.unmount());
  }
});
