import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import { FriendProfile, FriendRequest } from '../../domain/entities/Friend';

export interface FriendsFeed {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
  friendIds: string[];
  profiles: Record<string, FriendProfile>;
}

async function fetchFriends(): Promise<FriendsFeed | null> {
  const [incoming, outgoing, friendIds] = await Promise.all([
    container.friends.getIncoming.execute(),
    container.friends.getOutgoing.execute(),
    container.friends.getFriendIds.execute(),
  ]);
  if (!incoming.ok || !outgoing.ok || !friendIds.ok) return null;
  const uids = [...friendIds.data, ...outgoing.data.map(request => request.to)];
  const names = await container.friends.getProfiles.execute(uids);
  return {
    incoming: incoming.data,
    outgoing: outgoing.data,
    friendIds: friendIds.data,
    profiles: names.ok
      ? Object.fromEntries(names.data.map(profile => [profile.uid, profile]))
      : {},
  };
}

export function useFriendsFeed() {
  const [data, setData] = useState<FriendsFeed>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    const result = await fetchFriends();
    if (id !== requestId.current) return;
    if (result) setData(result);
    setError(!result);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        requestId.current++;
      };
    }, [refresh]),
  );

  return { data, error, loading, refresh };
}
