import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Avatar, isLocalPhoto } from '@features/profile/domain/entities/Avatar';
import { AvatarRepository } from '@features/profile/domain/repository/AvatarRepository';
import { AvatarDataSource } from '../datasources/AvatarDataSource';

export class FirebaseAvatarRepository implements AvatarRepository {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly remote: AvatarDataSource,
    private readonly local: AvatarRepository,
    private readonly photosEnabled: boolean,
  ) {}

  async getAvatar(): Promise<Result<Avatar>> {
    const local = await this.local.getAvatar();
    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) {
      return local.ok ? local : auth;
    }

    try {
      const remote = await this.remote.getAvatar(auth.data);
      if (!remote) {
        return local;
      }
      await this.local.saveAvatar(remote);
      return ok(remote);
    } catch (error) {
      return local.ok
        ? local
        : err(new AppError('NETWORK_ERROR', 'Could not load avatar', error));
    }
  }

  async saveAvatar(avatar: Avatar): Promise<Result<Avatar>> {
    if (avatar.kind === 'photo' && !this.photosEnabled) {
      return err(new AppError('VALIDATION_ERROR', 'Photo avatars are off'));
    }

    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) {
      return auth;
    }

    try {
      let saved: Avatar = avatar;
      if (avatar.kind === 'preset') {
        await this.remote.savePreset(auth.data, avatar);
      } else if (isLocalPhoto(avatar)) {
        saved = await this.remote.savePhoto(auth.data, avatar.uri);
      }
      // An already-uploaded photo is unchanged, so there is nothing to send.
      await this.local.saveAvatar(saved);
      return ok(saved);
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not save avatar', error));
    }
  }
}
