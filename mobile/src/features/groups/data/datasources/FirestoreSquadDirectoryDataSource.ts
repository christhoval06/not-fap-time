import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  where,
} from '@react-native-firebase/firestore';
import { SquadDirectoryDataSource } from './SquadDataSource';

const directory = () => collection(getFirestore(), 'squadDirectory');

export class FirestoreSquadDirectoryDataSource
  implements SquadDirectoryDataSource
{
  async browse(token: string | null) {
    const ref = directory();
    const sort = orderBy('memberCount', 'desc');
    const max = limit(30);
    const result = await getDocs(
      token
        ? query(ref, where('searchTokens', 'array-contains', token), sort, max)
        : query(ref, sort, max),
    );
    return result.docs.map(snap => ({ id: snap.id, data: snap.data() }));
  }

  async rank() {
    const result = await getDocs(
      query(directory(), orderBy('avgStreak', 'desc'), limit(50)),
    );
    return result.docs.map(snap => ({ id: snap.id, data: snap.data() }));
  }

  async listing(groupId: string) {
    const snap = await getDoc(doc(directory(), groupId));
    const data = snap.data();
    return data && { id: snap.id, data };
  }

  async stats(groupId: string) {
    const snap = await getDoc(
      doc(getFirestore(), 'groups', groupId, 'stats', 'summary'),
    );
    const data = snap.data();
    return data && { id: snap.id, data };
  }

  async avatars(uids: string[]) {
    if (uids.length === 0) return [];
    const result = await getDocs(
      query(
        collection(getFirestore(), 'leaderboard'),
        where(documentId(), 'in', uids),
      ),
    );
    return result.docs.map(snap => ({ id: snap.id, data: snap.data() }));
  }
}
