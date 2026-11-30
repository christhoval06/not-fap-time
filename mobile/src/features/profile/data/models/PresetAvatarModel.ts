import {
  AVATAR_ICON_IDS,
  AVATAR_TONE_IDS,
  PresetAvatar,
} from '@features/profile/domain/entities/Avatar';

export type PresetAvatarDto = Pick<PresetAvatar, 'iconId' | 'toneId'>;

export const PresetAvatarModel = {
  fromRaw(raw: unknown): PresetAvatar | null {
    if (!raw || typeof raw !== 'object') {
      return null;
    }

    const avatar = raw as Partial<PresetAvatarDto>;
    const iconId = AVATAR_ICON_IDS.find(id => id === avatar.iconId);
    const toneId = AVATAR_TONE_IDS.find(id => id === avatar.toneId);
    return iconId && toneId ? { kind: 'preset', iconId, toneId } : null;
  },

  toDto({ iconId, toneId }: PresetAvatar): PresetAvatarDto {
    return { iconId, toneId };
  },
};
