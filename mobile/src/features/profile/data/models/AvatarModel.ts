import {
  Avatar,
  AVATAR_ICON_IDS,
  AVATAR_TONE_IDS,
  AvatarIconId,
  AvatarToneId,
  DEFAULT_AVATAR,
} from '@features/profile/domain/entities/Avatar';

/** JSON shape persisted on the device. */
export interface AvatarModel {
  v: 1;
  kind: 'preset' | 'photo';
  iconId?: string;
  toneId?: string;
  uri?: string;
}

export function avatarToModel(avatar: Avatar): AvatarModel {
  return avatar.kind === 'photo'
    ? { v: 1, kind: 'photo', uri: avatar.uri }
    : { v: 1, kind: 'preset', iconId: avatar.iconId, toneId: avatar.toneId };
}

/** Parses stored JSON; anything unreadable falls back to the default avatar. */
export function avatarFromJson(raw: string | null): Avatar {
  if (!raw) {
    return DEFAULT_AVATAR;
  }
  try {
    const model = JSON.parse(raw) as Partial<AvatarModel>;
    if (
      model.kind === 'photo' &&
      typeof model.uri === 'string' &&
      model.uri.length > 0
    ) {
      return { kind: 'photo', uri: model.uri };
    }
    if (
      model.kind === 'preset' &&
      (AVATAR_ICON_IDS as readonly string[]).includes(model.iconId ?? '') &&
      (AVATAR_TONE_IDS as readonly string[]).includes(model.toneId ?? '')
    ) {
      return {
        kind: 'preset',
        iconId: model.iconId as AvatarIconId,
        toneId: model.toneId as AvatarToneId,
      };
    }
  } catch {
    // fall through to default
  }
  return DEFAULT_AVATAR;
}
