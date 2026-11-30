import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import { SquadRequestsDataSource } from './SquadDataSource';

const requests = () => collection(getFirestore(), 'squadJoinRequests');
const requestRef = (groupId: string, uid: string) =>
  doc(requests(), `${groupId}_${uid}`);

async function list(field: 'uid' | 'ownerUid', uid: string) {
  const result = await getDocs(query(requests(), where(field, '==', uid)));
  return result.docs.map(snap => ({ id: snap.id, data: snap.data() }));
}

export class FirestoreSquadRequestsDataSource
  implements SquadRequestsDataSource
{
  pending(uid: string) {
    return list('uid', uid);
  }
  incoming(uid: string) {
    return list('ownerUid', uid);
  }

  request(input: {
    groupId: string;
    uid: string;
    ownerUid: string;
    handle: string;
  }) {
    return setDoc(requestRef(input.groupId, input.uid), {
      ...input,
      createdAt: serverTimestamp(),
    });
  }

  remove(groupId: string, uid: string) {
    return deleteDoc(requestRef(groupId, uid));
  }
}
