import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Avatar } from '@features/profile/domain/entities/Avatar';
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
    if (this.photosEnabled && local.ok && local.data.kind === 'photo') {
      return local;
    }

    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) {
      return local.ok ? local : auth;
    }

    try {
      const preset = await this.remote.getPreset(auth.data);
      return preset ? ok(preset) : local;
    } catch (error) {
      return local.ok
        ? local
        : err(new AppError('NETWORK_ERROR', 'Could not load avatar', error));
    }
  }

  async saveAvatar(avatar: Avatar): Promise<Result<Avatar>> {
    if (avatar.kind === 'photo') {
      return this.local.saveAvatar(avatar);
    }

    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) {
      return auth;
    }

    try {
      await this.remote.savePreset(auth.data, avatar);
      await this.local.saveAvatar(avatar);
      return ok(avatar);
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not save avatar', error));
    }
  }
}
