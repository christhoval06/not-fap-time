import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  writeBatch,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { toHandleKey } from '@features/profile/domain/entities/Handle';
import { HandleProfile } from '@features/profile/domain/entities/HandleChangePolicy';
import {
  HandleClaimKind,
  HandleRepository,
} from '@features/profile/domain/repository/HandleRepository';
import { UserProfileModel } from '../models/UserProfileModel';

export class FirebaseHandleRepository implements HandleRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  getMyUid(): Promise<Result<string>> {
    return this.authRepository.ensureSignedIn();
  }

  async getMyHandle(): Promise<Result<string | null>> {
    const profile = await this.getMyProfile();
    return profile.ok ? ok(profile.data.handle) : profile;
  }

  async getMyProfile(): Promise<Result<HandleProfile>> {
    const uid = await this.getMyUid();
    if (!uid.ok) {
      return uid;
    }
    try {
      const snap = await getDoc(doc(getFirestore(), 'users', uid.data));
      return ok(UserProfileModel.toEntity(snap.data()));
    } catch (error) {
      return err(
        new AppError('NETWORK_ERROR', 'Could not load username', error),
      );
    }
  }

  async getHandleOwner(handle: string): Promise<Result<string | null>> {
    const uid = await this.getMyUid();
    if (!uid.ok) {
      return uid;
    }
    try {
      const snap = await getDoc(
        doc(getFirestore(), 'handles', toHandleKey(handle)),
      );
      const owner = snap.data()?.uid;
      return ok(typeof owner === 'string' ? owner : null);
    } catch (error) {
      return err(
        new AppError('NETWORK_ERROR', 'Could not check username', error),
      );
    }
  }

  async claimHandle(
    handle: string,
    kind: HandleClaimKind,
  ): Promise<Result<HandleProfile>> {
    const uid = await this.getMyUid();
    if (!uid.ok) {
      return uid;
    }
    try {
      const db = getFirestore();
      const userRef = doc(db, 'users', uid.data);
      const raw = (await getDoc(userRef)).data();
      const previous = UserProfileModel.toEntity(raw);
      const previousKey = UserProfileModel.handleKeyFromRaw(raw);
      if (kind === 'initial' && previous.handle !== null) {
        return err(new AppError('CONFLICT', 'A username is already assigned'));
      }
      const dto =
        kind === 'initial'
          ? UserProfileModel.toInitialDto(handle)
          : UserProfileModel.toChangeDto(handle, previous, serverTimestamp());

      // One atomic batch; rules cross-check both docs with getAfter() and
      // enforce the change limit and cooldown.
      const batch = writeBatch(db);
      batch.set(userRef, dto);
      if (previousKey !== dto.handleKey) {
        batch.set(doc(db, 'handles', dto.handleKey), { uid: uid.data });
        if (previousKey) {
          batch.delete(doc(db, 'handles', previousKey));
        }
      }
      await batch.commit();
      return ok({
        handle,
        changesUsed: dto.changeCount,
        lastChangedAt: kind === 'change' ? new Date() : previous.lastChangedAt,
      });
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'firestore/permission-denied') {
        // The registry doc already exists for someone else (or a rule failed).
        return err(new AppError('CONFLICT', 'This username is taken', error));
      }
      return err(
        new AppError('NETWORK_ERROR', 'Could not save username', error),
      );
    }
  }
}
