import type { FriendRow } from '../components/FriendListRow';
import type { FriendsFeed } from './useFriendsFeed';

export function getFriendSections(
  data: FriendsFeed | undefined,
  knownHandles: Record<string, string>,
) {
  if (!data) return [];
  const { incoming, outgoing, friendIds, profiles } = data;
  const sections: { key: FriendRow['kind']; data: FriendRow[] }[] = [
    {
      key: 'incoming',
      data: incoming.map(({ id, from, fromHandle }) => ({
        id,
        uid: from,
        handle: fromHandle,
        kind: 'incoming',
      })),
    },
    {
      key: 'outgoing',
      data: outgoing.map(({ id, to }) => ({
        id,
        uid: to,
        handle: profiles[to]?.handle ?? knownHandles[to],
        kind: 'outgoing',
      })),
    },
    {
      key: 'friends',
      data: friendIds.map(uid => ({
        id: uid,
        uid,
        handle: profiles[uid]?.handle ?? knownHandles[uid],
        kind: 'friends',
      })),
    },
  ];
  return sections;
}
