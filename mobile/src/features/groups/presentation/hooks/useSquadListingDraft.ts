import { useState } from 'react';
import {
  SQUAD_TAG_LIMIT,
  SquadListing,
  SquadProfile,
  SquadTag,
} from '../../domain/entities/Squad';

const emptyProfile: SquadProfile = {
  description: '',
  tags: [],
  focusArea: 'general',
};

export function useSquadListingDraft(listing: SquadListing | null | undefined) {
  const [draft, setDraft] = useState<SquadProfile>();
  const [publicDraft, setPublicDraft] = useState<boolean>();
  const profile = draft ?? listing ?? emptyProfile;

  function toggleTag(tag: SquadTag) {
    const tags = profile.tags.includes(tag)
      ? profile.tags.filter(item => item !== tag)
      : [...profile.tags, tag];
    if (tags.length <= SQUAD_TAG_LIMIT) setDraft({ ...profile, tags });
  }

  return {
    profile,
    listed: publicDraft ?? Boolean(listing),
    setPublicDraft,
    toggleTag,
    editProfile: (patch: Partial<SquadProfile>) =>
      setDraft({ ...profile, ...patch }),
    reset: () => {
      setDraft(undefined);
      setPublicDraft(undefined);
    },
  };
}
