import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { container } from '@core/di/container';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { RootTabParamList } from '@core/navigation/RootTabs';
import type { RanksStackParamList } from '@core/navigation/RanksStack';
import { useGroups } from './useGroups';
import { useSquadMembership } from './useSquadMembership';
import { useFocusedResource } from '@core/hooks/useFocusedResource';

export function useSquadDetails(groupId: string) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RanksStackParamList>>();
  const groups = useGroups();
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(
    () => container.squads.listing.execute(groupId),
    [groupId],
  );
  const details = useFocusedResource(load);
  const membership = useSquadMembership(
    groups.groups.map(group => group.id),
    !groups.loading && !groups.error,
    groups.refresh,
  );
  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        groups.refresh(),
        details.refresh(),
        membership.refresh(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  return {
    details,
    membership,
    groupsError: groups.error,
    refresh,
    refreshing,
    openRoom: (roomId: string, groupName: string) =>
      navigation
        .getParent<BottomTabNavigationProp<RootTabParamList>>()
        ?.navigate('Groups', {
          screen: 'GroupChat',
          params: { groupId: roomId, groupName },
          initial: false,
        }),
  };
}
