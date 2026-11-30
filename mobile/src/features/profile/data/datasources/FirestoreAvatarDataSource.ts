import {
  doc,
  getDoc,
  getFirestore,
  runTransaction,
} from '@react-native-firebase/firestore';
import { PresetAvatar } from '@features/profile/domain/entities/Avatar';
import { PresetAvatarModel } from '../models/PresetAvatarModel';
import { AvatarDataSource } from './AvatarDataSource';

export function avatarDocument(
  db: ReturnType<typeof getFirestore>,
  uid: string,
) {
  return doc(db, 'users', uid, 'profile', 'avatar');
}

export class FirestoreAvatarDataSource implements AvatarDataSource {
  async getPreset(uid: string): Promise<PresetAvatar | null> {
    const snapshot = await getDoc(avatarDocument(getFirestore(), uid));
    return PresetAvatarModel.fromRaw(snapshot.data());
  }

  async savePreset(uid: string, avatar: PresetAvatar): Promise<void> {
    const db = getFirestore();
    const entryRef = doc(db, 'leaderboard', uid);
    const preset = PresetAvatarModel.toDto(avatar);

    await runTransaction(db, async transaction => {
      const entry = await transaction.get(entryRef);
      transaction.set(avatarDocument(db, uid), preset);
      if (entry.exists()) {
        transaction.update(entryRef, { avatar: preset });
      }
    });
  }
}
