import { useCallback } from 'react';
import { ok } from '@core/errors/AppError';
import { container } from '@core/di/container';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

export function usePendingSquadListings(ids: string[], enabled: boolean) {
  const load = useCallback(async () => {
    const results = await Promise.all(
      ids.map(id => container.squads.listing.execute(id)),
    );
    const failure = results.find(result => !result.ok);
    if (failure && !failure.ok) return failure;
    return ok(
      results.flatMap(result =>
        result.ok && result.data ? [result.data] : [],
      ),
    );
  }, [ids]);
  return useFocusedResource(load, enabled && ids.length > 0);
}
