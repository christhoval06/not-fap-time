import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { getPublicEntriesById } from '@features/leaderboard/data/datasources/leaderboardDocuments';
import { buildAnonymousHandle } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import { FriendRequestModel } from '../models/FriendRequestModel';
import { FriendsDataSource } from './FriendsDataSource';

function requests() {
  return collection(getFirestore(), 'friendRequests');
}

async function getPublicHandle(uid: string) {
  // The owner profile is the source for the public handle in both rules.
  // It also covers sends immediately after a rename, before leaderboard sync.
  const profile = await getDoc(doc(getFirestore(), 'users', uid));
  const claimed = profile.data()?.handle;
  return typeof claimed === 'string' ? claimed : buildAnonymousHandle(uid);
}

async function callFriendAction(
  name: 'acceptFriendRequest' | 'removeFriend',
  uid: string,
) {
  await httpsCallable<{ uid: string }>(getFunctions(), name)({ uid });
}

export class FirestoreFriendsDataSource implements FriendsDataSource {
  async findUid(username: string) {
    const snapshot = await getDoc(doc(getFirestore(), 'handles', username));
    const uid = snapshot.data()?.uid;
    return typeof uid === 'string' ? uid : null;
  }

  async readRequests(uid: string, direction: 'from' | 'to') {
    const snapshot = await getDocs(
      query(requests(), where(direction, '==', uid)),
    );
    return snapshot.docs.flatMap(entry => {
      const request = FriendRequestModel.fromRaw(entry.id, entry.data());
      return request ? [request] : [];
    });
  }

  async send(uid: string, target: string) {
    const handle = await getPublicHandle(uid);
    await setDoc(doc(requests(), `${uid}_${target}`), {
      ...FriendRequestModel.toDto(uid, target, handle),
      createdAt: serverTimestamp(),
    });
  }

  async accept(uid: string) {
    await callFriendAction('acceptFriendRequest', uid);
  }

  async declineOrCancel(requestId: string) {
    await deleteDoc(doc(requests(), requestId));
  }

  async getFriendIds(uid: string) {
    const snapshot = await getDocs(
      collection(getFirestore(), 'users', uid, 'friends'),
    );
    return snapshot.docs.map(entry => entry.id);
  }

  async remove(uid: string) {
    await callFriendAction('removeFriend', uid);
  }

  async getProfiles(uids: readonly string[]) {
    const entries = await getPublicEntriesById(uids);
    return entries.flatMap(entry => {
      const handle = entry.data().handle;
      return typeof handle === 'string' ? [{ uid: entry.id, handle }] : [];
    });
  }
}
