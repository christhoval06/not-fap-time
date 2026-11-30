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
  /** Small, on-device `data:image/...;base64,` URI. Never uploaded. */
  uri: string;
}

export type Avatar = PresetAvatar | PhotoAvatar;

export const DEFAULT_AVATAR: PresetAvatar = {
  kind: 'preset',
  iconId: 'shield',
  toneId: 'streak',
};

/** Upper bound for a stored photo (base64 chars), keeping local storage small. */
export const MAX_PHOTO_URI_LENGTH = 400_000;

export function isValidAvatar(avatar: Avatar): boolean {
  if (avatar.kind === 'preset') {
    return (
      (AVATAR_ICON_IDS as readonly string[]).includes(avatar.iconId) &&
      (AVATAR_TONE_IDS as readonly string[]).includes(avatar.toneId)
    );
  }
  return (
    avatar.uri.startsWith('data:image/') &&
    avatar.uri.includes(';base64,') &&
    avatar.uri.length <= MAX_PHOTO_URI_LENGTH
  );
}

/** The avatar to display: photos fall back to the default icon when photos are disabled. */
export function visibleAvatar(avatar: Avatar, photosEnabled: boolean): Avatar {
  return avatar.kind === 'photo' && !photosEnabled ? DEFAULT_AVATAR : avatar;
}
