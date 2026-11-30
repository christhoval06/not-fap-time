import {
  Avatar,
  PhotoAvatar,
  PresetAvatar,
} from '@features/profile/domain/entities/Avatar';

export interface AvatarDataSource {
  /** The public avatar (preset or uploaded photo), or null if none is saved. */
  getAvatar(uid: string): Promise<Avatar | null>;
  savePreset(uid: string, avatar: PresetAvatar): Promise<void>;
  /** Uploads a local square photo and makes it the public avatar. */
  savePhoto(uid: string, localUri: string): Promise<PhotoAvatar>;
}
