import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { container } from '@core/di/container';
import {
  SQUAD_FOCUS_AREAS,
  SQUAD_TAGS,
  SquadListing,
} from '../../domain/entities/Squad';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

export function useSquadDirectory(enabled: boolean) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const load = useCallback(() => {
    const search = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const labelsFor = (listing: SquadListing) => [
      t(`squads.focus.${listing.focusArea}`),
      ...listing.tags.map(tag => t(`squads.tags.${tag}`)),
    ];
    const matchesLabel = (label: string) => {
      const normalized = label.toLowerCase();
      return search === normalized || search.startsWith(`${normalized} `);
    };
    const tag = SQUAD_TAGS.find(id => matchesLabel(t(`squads.tags.${id}`)));
    const focus = SQUAD_FOCUS_AREAS.find(id =>
      matchesLabel(t(`squads.focus.${id}`)),
    );
    return container.squads.browse.execute(query, {
      token: (tag ?? focus)?.toLowerCase(),
      labels: labelsFor,
    });
  }, [query, t]);
  const resource = useFocusedResource(load, enabled || query.trim().length > 0);
  return { ...resource, query, setQuery };
}
