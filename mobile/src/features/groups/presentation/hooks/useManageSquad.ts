import { useRef, useState } from 'react';
import { container } from '@core/di/container';
import type {
  SquadJoinRequest,
  SquadSprintLength,
} from '../../domain/entities/Squad';
import type {
  SquadErrorKind,
  SquadResult,
} from '../../domain/repository/SquadRepositories';
import { useManagedSquadResources } from './useManagedSquadResources';

import { useSquadListingDraft } from './useSquadListingDraft';

export function useManageSquad(groupId: string) {
  const { details, incoming } = useManagedSquadResources(groupId);
  const [refreshing, setRefreshing] = useState(false);
  const listingDraft = useSquadListingDraft(details.data?.listing);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SquadErrorKind>();
  const lock = useRef(false);
  async function run<T>(
    action: () => Promise<SquadResult<T>>,
    update: (succeeded: boolean) => Promise<unknown>,
  ) {
    if (!details.data?.owner || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const result = await action();
      if (!result.ok) setError(result.error.kind);
      await update(result.ok);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function save() {
    const { description, tags, focusArea } = listingDraft.profile;
    return run(
      () =>
        listingDraft.listed
          ? container.squads.publish.execute(groupId, {
              description,
              tags,
              focusArea,
            })
          : container.squads.unpublish.execute(groupId),
      async succeeded => {
        await Promise.all([details.refresh(), incoming.refresh()]);
        if (succeeded) listingDraft.reset();
      },
    );
  }

  function decide(request: SquadJoinRequest, approved: boolean) {
    return run(
      () =>
        approved
          ? container.squads.approve.execute(groupId, request.uid)
          : container.squads.decline.execute(groupId, request.uid),
      async succeeded => {
        if (approved && succeeded)
          void container.groups.syncKeys.execute(groupId);
        await Promise.all([details.refresh(), incoming.refresh()]);
      },
    );
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([details.refresh(), incoming.refresh()]);
    } finally {
      setRefreshing(false);
    }
  }

  return {
    details,
    incoming,
    refresh,
    refreshing,
    listingDraft,
    busy,
    error,
    inviteVisible,
    setInviteVisible,
    save,
    decide,
    setSprint: (length: SquadSprintLength | null) =>
      run(
        () => container.squads.setSprint.execute(groupId, length),
        details.refresh,
      ),
  };
}
