import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  runTransaction,
  where,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Group } from '@features/groups/domain/entities/Group';
import { GroupRepository } from '@features/groups/domain/repository/GroupRepository';
import { GroupModel } from '../models/GroupModel';

const INITIAL_KEY_VERSION = 1;

export class FirebaseGroupRepository implements GroupRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  async getMyGroups(): Promise<Result<Group[]>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const groupsRef = collection(db, 'groups');
      const myQuery = query(
        groupsRef,
        where('memberIds', 'array-contains', authResult.data),
      );
      const snapshot = await getDocs(myQuery);
      const groups = snapshot.docs.map(docSnap =>
        GroupModel.fromRaw(docSnap.id, docSnap.data()),
      );
      groups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return ok(groups);
    } catch (error) {
      console.error('[FirebaseGroupRepository] getMyGroups:', error);
      return err(new AppError('NETWORK_ERROR', 'Could not load groups', error));
    }
  }

  async getGroup(groupId: string): Promise<Result<Group>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }
    try {
      const snap = await getDoc(doc(getFirestore(), 'groups', groupId));
      if (!snap.exists()) {
        return err(new AppError('NOT_FOUND', 'Group not found'));
      }
      return ok(GroupModel.fromRaw(snap.id, snap.data()));
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not load group', error));
    }
  }

  async claimKeyBootstrap(
    groupId: string,
    keyId: string,
  ): Promise<Result<boolean>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }
    try {
      const ref = doc(getFirestore(), 'groups', groupId);
      // Transaction + write-once rule: concurrent claimers serialize, exactly one wins.
      const won = await runTransaction(getFirestore(), async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          return false;
        }
        const existing = snap.data()?.keyBootstrapKeyId;
        if (typeof existing === 'string') {
          return existing === keyId;
        }
        tx.update(ref, { keyBootstrapKeyId: keyId, keyVersion: 1 });
        return true;
      });
      return ok(won);
    } catch (error) {
      return err(
        new AppError(
          'NETWORK_ERROR',
          'Could not claim group key bootstrap',
          error,
        ),
      );
    }
  }

  async createGroup(
    name: string,
    bootstrapKeyId: string,
  ): Promise<Result<Group>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const uid = authResult.data;
      const createdAtMs = Date.now();
      const docRef = await addDoc(collection(db, 'groups'), {
        name,
        memberIds: [uid],
        createdBy: uid,
        keyVersion: INITIAL_KEY_VERSION,
        keyBootstrapKeyId: bootstrapKeyId,
        createdAtMs,
      });

      return ok({
        id: docRef.id,
        createdBy: uid,
        sprint: null,
        name,
        memberIds: [uid],
        keyVersion: INITIAL_KEY_VERSION,
        keyBootstrapKeyId: bootstrapKeyId,
        createdAt: new Date(createdAtMs),
      });
    } catch (error) {
      console.error('[FirebaseGroupRepository] createGroup:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not create group', error),
      );
    }
  }
}
