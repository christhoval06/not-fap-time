import { useCallback } from 'react';
import { ok } from '@core/errors/AppError';
import { container } from '@core/di/container';
import { Group } from '../../domain/entities/Group';
import { SQUAD_STATS_MINIMUM } from '../../domain/entities/Squad';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

export function useSquadMemberDetails(group: Group) {
  const { id, memberIds } = group;
  const load = useCallback(async () => {
    const [listing, stats, avatars] = await Promise.all([
      container.squads.listing.execute(id),
      memberIds.length >= SQUAD_STATS_MINIMUM
        ? container.squads.stats.execute(id)
        : Promise.resolve(ok(null)),
      container.squads.avatars.execute(memberIds),
    ]);
    return ok({ listing, stats, avatars });
  }, [id, memberIds]);
  return useFocusedResource(load).data;
}
