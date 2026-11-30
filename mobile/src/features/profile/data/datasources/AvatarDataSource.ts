import { PresetAvatar } from '@features/profile/domain/entities/Avatar';

export interface AvatarDataSource {
  getPreset(uid: string): Promise<PresetAvatar | null>;
  savePreset(uid: string, avatar: PresetAvatar): Promise<void>;
}
