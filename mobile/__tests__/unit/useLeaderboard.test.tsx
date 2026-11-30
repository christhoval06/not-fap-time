import React, { useEffect } from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { container } from '@core/di/container';
import { ok } from '@core/errors/AppError';
import { useLeaderboard } from '@features/leaderboard/presentation/hooks/useLeaderboard';

jest.mock('@core/di/container', () => ({
  container: {
    leaderboard: {
      syncMyEntry: { execute: jest.fn() },
      getTopEntries: { execute: jest.fn() },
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
