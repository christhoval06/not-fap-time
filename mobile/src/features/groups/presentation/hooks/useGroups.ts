import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { Group } from '@features/groups/domain/entities/Group';
import { JoinedGroup } from '@features/groups/domain/entities/GroupInvite';

/**
 * Background key distribution: any member holding a group key wraps it for
 * newly joined members / new devices whenever the groups list loads.
 */
function syncKeysInBackground(groups: Group[]): void {
  for (const group of groups) {
    void container.groups.syncKeys.execute(group.id);
  }
}

export function useGroups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinFailed, setJoinFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sequence = useRef(0);
  const load = useCallback(async () => {
    const id = ++sequence.current;
    const result = await container.groups.getMyGroups.execute();
    if (id !== sequence.current) return;
    if (result.ok) {
      setGroups(result.data);
      setError(null);
      syncKeysInBackground(result.data);
    } else {
      setError(result.error.code);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const listener = AppState.addEventListener('change', state => {
        if (state === 'active') void load();
      });
      return () => {
        sequence.current++;
        listener.remove();
      };
    }, [load]),
  );

  const createGroup = useCallback(async (name: string) => {
    setCreating(true);
    const result = await container.groups.createGroup.execute(name);
    setCreating(false);
    if (result.ok) {
      hapticsService.success();
      sequence.current++;
      setError(null);
      setLoading(false);
      setGroups(prev => [
        result.data,
        ...prev.filter(group => group.id !== result.data.id),
      ]);
      return true;
    }
    hapticsService.error();
    return false;
  }, []);

  const joinGroup = useCallback(
    async (code: string): Promise<JoinedGroup | null> => {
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
    refresh: load,
    createGroup,
    joinGroup,
    clearJoinError,
  };
}
