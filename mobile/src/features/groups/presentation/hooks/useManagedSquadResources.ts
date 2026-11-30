import { useCallback } from 'react';
import { container } from '@core/di/container';
import { err, ok } from '@core/errors/AppError';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

export function useManagedSquadResources(groupId: string) {
  const load = useCallback(async () => {
    const [group, listing, session] = await Promise.all([
      container.groups.getGroup.execute(groupId),
      container.squads.listing.execute(groupId),
      container.auth.getSession.execute(),
    ]);
    if (!group.ok || !session.ok) return err({ kind: 'unavailable' } as const);
    if (!listing.ok) return listing;
    if (!session.data) return err({ kind: 'forbidden' } as const);
    return ok({
      group: group.data,
      listing: listing.data,
      owner: group.data.createdBy === session.data.uid,
    });
  }, [groupId]);
  const details = useFocusedResource(load);
  const incomingLoad = useCallback(
    () => container.squads.incoming.execute(groupId),
    [groupId],
  );
  const incoming = useFocusedResource(
    incomingLoad,
    details.data?.owner === true,
  );
  return { details, incoming };
}
