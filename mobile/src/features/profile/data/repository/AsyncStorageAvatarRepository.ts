import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { Avatar } from '@features/profile/domain/entities/Avatar';
import { AvatarRepository } from '@features/profile/domain/repository/AvatarRepository';
import { avatarFromJson, avatarToModel } from '../models/AvatarModel';

const AVATAR_KEY = '@notfap/profile_avatar';

/** Device cache for presets and local storage for photo avatars. */
export class AsyncStorageAvatarRepository implements AvatarRepository {
  async getAvatar(): Promise<Result<Avatar>> {
    try {
      return ok(avatarFromJson(await AsyncStorage.getItem(AVATAR_KEY)));
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not read avatar', e));
    }
  }

  async saveAvatar(avatar: Avatar): Promise<Result<Avatar>> {
    try {
      await AsyncStorage.setItem(
        AVATAR_KEY,
        JSON.stringify(avatarToModel(avatar)),
      );
      return ok(avatar);
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not save avatar', e));
    }
  }
}
