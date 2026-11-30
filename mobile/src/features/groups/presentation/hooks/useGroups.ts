import { useCallback, useEffect, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { Group } from '@features/groups/domain/entities/Group';
import { JoinedGroup } from '@features/groups/domain/entities/GroupInvite';

interface UseGroupsState {
  groups: Group[];
  loading: boolean;
  creating: boolean;
  joining: boolean;
  joinFailed: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createGroup: (name: string) => Promise<boolean>;
  joinGroup: (code: string) => Promise<JoinedGroup | null>;
  clearJoinError: () => void;
}

/**
 * Background key distribution: any member holding a group key wraps it for
 * newly joined members / new devices whenever the groups list loads.
 */
function syncKeysInBackground(groups: Group[]): void {
  for (const group of groups) {
    void container.groups.syncKeys.execute(group.id);
  }
}

export function useGroups(): UseGroupsState {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinFailed, setJoinFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isCancelled: () => boolean = () => false) => {
    const result = await container.groups.getMyGroups.execute();
    if (isCancelled()) {
      return;
    }
    if (result.ok) {
      setGroups(result.data);
      setError(null);
      syncKeysInBackground(result.data);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initial = async () => {
      const result = await container.groups.getMyGroups.execute();
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setGroups(result.data);
        syncKeysInBackground(result.data);
      } else {
        setError(result.error.message);
      }
      setLoading(false);
    };
    void initial();
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    await load();
  }, [load]);

  const createGroup = useCallback(async (name: string) => {
    setCreating(true);
    const result = await container.groups.createGroup.execute(name);
    setCreating(false);
    if (result.ok) {
      hapticsService.success();
      setGroups((prev) => [result.data, ...prev]);
      return true;
    }
    hapticsService.error();
    setError(result.error.message);
    return false;
  }, []);

  const joinGroup = useCallback(
    async (code: string) => {
      setJoining(true);
      setJoinFailed(false);
      const result = await container.groups.acceptInvite.execute(code);
      setJoining(false);
      if (!result.ok) {
        hapticsService.error();
        setJoinFailed(true);
        return null;
      }
      hapticsService.success();
      void load();
      return result.data;
    },
    [load],
  );

  const clearJoinError = useCallback(() => setJoinFailed(false), []);

  return {
    groups,
    loading,
    creating,
    joining,
    joinFailed,
    error,
    refresh,
    createGroup,
    joinGroup,
    clearJoinError,
  };
}
