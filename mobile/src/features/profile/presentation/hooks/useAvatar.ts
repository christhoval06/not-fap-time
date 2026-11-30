import { useCallback, useState } from 'react';
import { featureFlags } from '@configs/features';
import { container } from '@core/di/container';
import {
  Avatar,
  AvatarIconId,
  AvatarToneId,
  DEFAULT_AVATAR,
  PresetAvatar,
} from '@features/profile/domain/entities/Avatar';
import { PhotoSource } from '@features/profile/domain/repository/PhotoPicker';
import { useCurrentAvatar } from './AvatarProvider';

export type AvatarError = 'save' | 'pick' | null;

export interface UseAvatarState {
  avatar: Avatar;
  /** Edits in the picker; committed only on save. */
  draft: Avatar;
  /** Last preset chosen, so removing a photo returns to it. */
  draftPreset: PresetAvatar;
  editing: boolean;
  /** Whether the photo option is offered (feature flag). */
  photosEnabled: boolean;
  busy: boolean;
  error: AvatarError;
  openEditor: () => void;
  closeEditor: () => void;
  selectIcon: (iconId: AvatarIconId) => void;
  selectTone: (toneId: AvatarToneId) => void;
  pickPhoto: (source: PhotoSource) => Promise<void>;
  removePhoto: () => void;
  save: () => Promise<void>;
}

export function useAvatar(): UseAvatarState {
  const { avatar, setAvatar } = useCurrentAvatar();
  const [draft, setDraft] = useState<Avatar>(DEFAULT_AVATAR);
  const [draftPreset, setDraftPreset] = useState<PresetAvatar>(DEFAULT_AVATAR);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AvatarError>(null);

  const openEditor = useCallback(() => {
    setDraft(avatar);
    setDraftPreset(avatar.kind === 'preset' ? avatar : DEFAULT_AVATAR);
    setError(null);
    setEditing(true);
  }, [avatar]);

  const closeEditor = useCallback(() => setEditing(false), []);

  const selectIcon = useCallback(
    (iconId: AvatarIconId) => {
      const next: PresetAvatar = { ...draftPreset, iconId };
      setDraftPreset(next);
      setDraft(next);
    },
    [draftPreset],
  );

  const selectTone = useCallback(
    (toneId: AvatarToneId) => {
      const next: PresetAvatar = { ...draftPreset, toneId };
      setDraftPreset(next);
      setDraft(next);
    },
    [draftPreset],
  );

  const pickPhoto = useCallback(async (source: PhotoSource) => {
    if (!featureFlags.avatarPhotos) {
      return;
    }
    setBusy(true);
    setError(null);
    const result = await container.profile.pickAvatarPhoto.execute(source);
    if (!result.ok) {
      setError('pick');
    } else if (result.data) {
      setDraft(result.data);
    }
    setBusy(false);
  }, []);

  const removePhoto = useCallback(() => setDraft(draftPreset), [draftPreset]);

  const save = useCallback(async () => {
    setBusy(true);
    setError(null);
    const result = await container.profile.saveAvatar.execute(draft);
    setBusy(false);
    if (result.ok) {
      setAvatar(result.data);
      setEditing(false);
    } else {
      setError('save');
    }
  }, [draft, setAvatar]);

  return {
    avatar,
    draft,
    draftPreset,
    editing,
    photosEnabled: featureFlags.avatarPhotos,
    busy,
    error,
    openEditor,
    closeEditor,
    selectIcon,
    selectTone,
    pickPhoto,
    removePhoto,
    save,
  };
}
