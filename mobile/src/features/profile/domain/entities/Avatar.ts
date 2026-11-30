export const AVATAR_ICON_IDS = [
  'shield',
  'flame',
  'mountain',
  'moon',
  'zap',
  'tree',
  'compass',
  'anchor',
  'bird',
  'target',
] as const;
export type AvatarIconId = (typeof AVATAR_ICON_IDS)[number];

/** Tones map to theme tokens in presentation, so every theme restyles them. */
export const AVATAR_TONE_IDS = [
  'streak',
  'primary',
  'milestone',
  'reset',
  'neutral',
] as const;
export type AvatarToneId = (typeof AVATAR_TONE_IDS)[number];

export interface PresetAvatar {
  kind: 'preset';
  iconId: AvatarIconId;
  toneId: AvatarToneId;
}

export interface PhotoAvatar {
  kind: 'photo';
  /**
   * A square JPEG. Before saving it is a local `file://` URI from the picker;
   * once saved it is the public download URL shown to other members.
   */
  uri: string;
}

export type Avatar = PresetAvatar | PhotoAvatar;

export const DEFAULT_AVATAR: PresetAvatar = {
  kind: 'preset',
  iconId: 'shield',
  toneId: 'streak',
};

/** Side of the square avatar photo, in pixels (1:1 aspect ratio). */
export const AVATAR_PHOTO_PX = 512;

/** Upper bound for a photo URI; download URLs are well under this. */
export const MAX_PHOTO_URI_LENGTH = 512;

const LOCAL_PHOTO = /^file:\/\/\S+$/;
const REMOTE_PHOTO = /^https?:\/\/\S+$/;

/** True for a picked photo that still has to be uploaded. */
export function isLocalPhoto(avatar: Avatar): avatar is PhotoAvatar {
  return avatar.kind === 'photo' && LOCAL_PHOTO.test(avatar.uri);
}

/** True for a photo that has been uploaded and can be shown to others. */
export function isRemotePhoto(avatar: Avatar): avatar is PhotoAvatar {
  return avatar.kind === 'photo' && REMOTE_PHOTO.test(avatar.uri);
}

export function isValidAvatar(avatar: Avatar): boolean {
  if (avatar.kind === 'preset') {
    return (
      (AVATAR_ICON_IDS as readonly string[]).includes(avatar.iconId) &&
      (AVATAR_TONE_IDS as readonly string[]).includes(avatar.toneId)
    );
  }
  return (
    avatar.uri.length <= MAX_PHOTO_URI_LENGTH &&
    (isLocalPhoto(avatar) || isRemotePhoto(avatar))
  );
}

/** The avatar to display: photos fall back to the default icon when photos are disabled. */
export function visibleAvatar(avatar: Avatar, photosEnabled: boolean): Avatar {
  return avatar.kind === 'photo' && !photosEnabled ? DEFAULT_AVATAR : avatar;
}
