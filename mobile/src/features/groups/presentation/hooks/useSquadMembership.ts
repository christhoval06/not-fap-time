import { useMemo, useRef, useState } from 'react';
import { container } from '@core/di/container';
import { SquadListing } from '../../domain/entities/Squad';
import { squadJoinState } from '../../domain/entities/SquadStatus';
import type { SquadErrorKind } from '../../domain/repository/SquadRepositories';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

const loadPending = () => container.squads.pending.execute();

export function useSquadMembership(
  ids: string[],
  membershipReady: boolean,
  refreshGroups: () => Promise<void>,
) {
  const pending = useFocusedResource(loadPending);
  const groups = new Set(ids);
  const requestedIds = useMemo(
    () => pending.data?.map(request => request.groupId) ?? [],
    [pending.data],
  );
  const pendingIds = new Set(requestedIds);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<
    Record<string, SquadErrorKind | undefined>
  >({});
  const locks = useRef(new Set<string>());
  const state = (id: string) => squadJoinState(id, groups, pendingIds);

  async function toggle(listing: SquadListing) {
    const id = listing.id;
    const current = state(id);
    if (
      !membershipReady ||
      !pending.data ||
      current === 'member' ||
      locks.current.has(id)
    )
      return;

    locks.current.add(id);
    setBusyIds(new Set(locks.current));
    setErrors(previous => ({ ...previous, [id]: undefined }));
    try {
      const result =
        current === 'requested'
          ? await container.squads.cancel.execute(id)
          : await container.squads.request.execute(listing);
      if (!result.ok)
        setErrors(previous => ({ ...previous, [id]: result.error.kind }));
      // A request can disappear when its owner approves it on another device.
      await Promise.all([pending.refresh(), refreshGroups()]);
    } finally {
      locks.current.delete(id);
      setBusyIds(new Set(locks.current));
    }
  }

  return {
    state,
    pendingError: pending.error,
    requestedIds,
    busyIds,
    error: (id: string) =>
      errors[id] ?? (state(id) === 'member' ? undefined : pending.error),
    disabled: (id: string) =>
      state(id) !== 'member' &&
      (!membershipReady || !pending.data || busyIds.has(id)),
    toggle,
    refresh: pending.refresh,
  };
}
