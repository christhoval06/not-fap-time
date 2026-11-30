import { useEffect } from 'react';
import { container } from '@core/di/container';

/**
 * Right after sign-in, gives a new member a random starter username and
 * publishes it to their leaderboard entry.
 */
export function useEnsureHandle(): void {
  useEffect(() => {
    void container.profile.ensureHandle.execute().then(result => {
      if (result.ok) {
        void container.leaderboard.syncMyEntry.execute();
      }
    });
  }, []);
}
