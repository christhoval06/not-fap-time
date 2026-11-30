import {
  doc,
  getDoc,
  getFirestore,
  runTransaction,
} from '@react-native-firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  listAll,
  putFile,
  ref,
} from '@react-native-firebase/storage';
import {
  Avatar,
  PhotoAvatar,
  PresetAvatar,
} from '@features/profile/domain/entities/Avatar';
import { PresetAvatarModel } from '../models/PresetAvatarModel';
import {
  PublicAvatarDto,
  PublicAvatarModel,
} from '../models/PublicAvatarModel';
import { AvatarDataSource } from './AvatarDataSource';

export function avatarDocument(
  db: ReturnType<typeof getFirestore>,
  uid: string,
) {
  return doc(db, 'users', uid, 'profile', 'avatar');
}

/** Folder holding a user's uploaded avatar; mirrors storage.rules. */
function photoFolder(uid: string) {
  return ref(getStorage(), `avatars/${uid}`);
}

/** A fresh name per upload, so cached images never show a stale photo. */
function newPhotoName(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}${random}.jpg`;
}

export class FirestoreAvatarDataSource implements AvatarDataSource {
  async getAvatar(uid: string): Promise<Avatar | null> {
    const snapshot = await getDoc(avatarDocument(getFirestore(), uid));
    return PublicAvatarModel.fromRaw(snapshot.data());
  }

  async savePreset(uid: string, avatar: PresetAvatar): Promise<void> {
    await this.publish(uid, PresetAvatarModel.toDto(avatar));
    await this.deletePhotos(uid, null);
  }

  async savePhoto(uid: string, localUri: string): Promise<PhotoAvatar> {
    const name = newPhotoName();
    const objectRef = ref(photoFolder(uid), name);
    await putFile(objectRef, localUri, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });
    const photo: PhotoAvatar = {
      kind: 'photo',
      uri: await getDownloadURL(objectRef),
    };
    await this.publish(uid, { photoUrl: photo.uri });
    await this.deletePhotos(uid, name);
    return photo;
  }

  /** Saves the profile avatar and mirrors it onto an existing leaderboard entry. */
  private async publish(uid: string, dto: PublicAvatarDto): Promise<void> {
    const db = getFirestore();
    const entryRef = doc(db, 'leaderboard', uid);
    await runTransaction(db, async transaction => {
      const entry = await transaction.get(entryRef);
      transaction.set(avatarDocument(db, uid), dto);
      if (entry.exists()) {
        transaction.update(entryRef, { avatar: dto });
      }
    });
  }

  /** Best-effort removal of replaced photos; a leftover file is harmless. */
  private async deletePhotos(uid: string, keep: string | null): Promise<void> {
    try {
      const { items } = await listAll(photoFolder(uid));
      await Promise.all(
        items
          .filter(item => item.name !== keep)
          .map(item => deleteObject(item)),
      );
    } catch {
      // Ignored: the saved avatar is already correct.
    }
  }
}
