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
import {
  ChallengeDocument,
  ChallengesDataSource,
} from './ChallengesDataSource';

export function pointsSummaryDocument(
  db: ReturnType<typeof getFirestore>,
  uid: string,
) {
  return doc(db, 'users', uid, 'points', 'summary');
}

export class FirestoreChallengesDataSource implements ChallengesDataSource {
  async getActiveChallenges(): Promise<ChallengeDocument[]> {
    const catalog = collection(getFirestore(), 'challenges');
    const snapshot = await getDocs(query(catalog, where('active', '==', true)));
    return snapshot.docs.map(item => ({ id: item.id, data: item.data() }));
  }

  async getProgress(uid: string): Promise<ChallengeDocument[]> {
    const snapshot = await getDocs(
      collection(getFirestore(), 'users', uid, 'challengeProgress'),
    );
    return snapshot.docs.map(item => ({ id: item.id, data: item.data() }));
  }

  join(uid: string, id: string): Promise<void> {
    return setDoc(doc(getFirestore(), 'users', uid, 'challengeProgress', id), {
      joinedAt: serverTimestamp(),
    });
  }

  leave(uid: string, id: string): Promise<void> {
    return deleteDoc(
      doc(getFirestore(), 'users', uid, 'challengeProgress', id),
    );
  }

  async getPointsSummary(
    uid: string,
  ): Promise<Record<string, unknown> | undefined> {
    const snapshot = await getDoc(pointsSummaryDocument(getFirestore(), uid));
    return snapshot.data();
  }
}
