import { container } from '@core/di/container';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

const load = () => container.squads.rank.execute();

export function useSquadRankings() {
  return useFocusedResource(load);
}
