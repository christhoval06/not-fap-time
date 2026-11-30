import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { useGroups } from './useGroups';
import { useSquadDirectory } from './useSquadDirectory';
import { usePendingSquadListings } from './usePendingSquadListings';
import { useSquadMembership } from './useSquadMembership';

export function useCommunityScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<GroupsStackParamList>>();
  const groups = useGroups();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, select] = useState<string | null>(null);
  const [discover, setDiscover] = useState(false);
  const [modal, setModal] = useState<'create' | 'join' | 'sos' | null>(null);
  const directory = useSquadDirectory(discover);
  const membership = useSquadMembership(
    groups.groups.map(group => group.id),
    !groups.loading && !groups.error,
    groups.refresh,
  );
  const pendingListings = usePendingSquadListings(
    membership.requestedIds,
    discover && directory.query.trim().length === 0,
  );
  const pending =
    pendingListings.data?.filter(
      squad => membership.state(squad.id) === 'requested',
    ) ?? [];
  const pendingIds = new Set(pending.map(squad => squad.id));
  const listings =
    directory.data?.filter(squad => !pendingIds.has(squad.id)) ?? [];
  const active = groups.groups.find(group => group.id === selectedId);
  const activeGroups = active
    ? [active, ...groups.groups.filter(group => group.id !== active.id)]
    : groups.groups;
  const openRoom = (groupId: string, groupName: string) =>
    navigation.navigate('GroupChat', { groupId, groupName });
  const manage = (groupId: string) =>
    navigation.navigate('ManageSquad', { groupId });

  function changeSelection(key: string) {
    setDiscover(key === '');
    select(key || null);
    directory.setQuery('');
  }

  function closeModal() {
    groups.clearJoinError();
    setModal(null);
  }

  async function join(code: string) {
    const joined = await groups.joinGroup(code);
    if (joined) {
      closeModal();
      openRoom(joined.groupId, joined.groupName);
    }
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        groups.refresh(),
        directory.refresh(),
        membership.refresh(),
        pendingListings.refresh(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  return {
    groups,
    directory,
    membership,
    pendingListings,
    pending,
    listings,
    activeGroups,
    modal,
    setModal,
    selectedId,
    changeSelection,
    showingDirectory: discover || directory.query.trim().length > 0,
    openRoom,
    manage,
    closeModal,
    join,
    openProfile: () => navigation.getParent()?.navigate('Profile'),
    refresh,
    refreshing,
  };
}
