import {
  Avatar,
  isRemotePhoto,
  isValidAvatar,
  PhotoAvatar,
} from '@features/profile/domain/entities/Avatar';
import { PresetAvatarDto, PresetAvatarModel } from './PresetAvatarModel';

/** Uploaded photo as stored in Firestore; mirrors `isPhotoAvatar` in firestore.rules. */
export interface PhotoAvatarDto {
  photoUrl: string;
}

/** Avatar shape written to users/{uid}/profile/avatar and leaderboard/{uid}. */
export type PublicAvatarDto = PresetAvatarDto | PhotoAvatarDto;

export const PublicAvatarModel = {
  fromRaw(raw: unknown): Avatar | null {
    const preset = PresetAvatarModel.fromRaw(raw);
    if (preset) {
      return preset;
    }
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const { photoUrl } = raw as Partial<PhotoAvatarDto>;
    if (typeof photoUrl !== 'string') {
      return null;
    }
    const photo: PhotoAvatar = { kind: 'photo', uri: photoUrl };
    return isRemotePhoto(photo) && isValidAvatar(photo) ? photo : null;
  },

  /** Only presets and uploaded photos are public; a local photo must be uploaded first. */
  toDto(avatar: Avatar): PublicAvatarDto | null {
    if (avatar.kind === 'preset') {
      return PresetAvatarModel.toDto(avatar);
    }
    return isRemotePhoto(avatar) ? { photoUrl: avatar.uri } : null;
  },
};
