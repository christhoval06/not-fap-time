import React from 'react';
import { AvatarCircle, PresetAvatarView } from '@core/ui';
import type { Avatar } from '@features/profile/domain/entities/Avatar';

export function RankingAvatar({
  avatar,
  size,
}: {
  avatar: Avatar;
  size: number;
}) {
  return avatar.kind === 'photo' ? (
    <AvatarCircle size={size} imageUri={avatar.uri} />
  ) : (
    <PresetAvatarView avatar={avatar} size={size} />
  );
}
