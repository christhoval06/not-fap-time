import React from 'react';
import { AvatarCircle, PresetAvatarView } from '@core/ui';
import { Avatar } from '@features/profile/domain/entities/Avatar';

interface AvatarViewProps {
  avatar: Avatar;
  size: number;
  accessibilityLabel?: string;
}

export function AvatarView({
  avatar,
  size,
  accessibilityLabel,
}: AvatarViewProps): React.JSX.Element {
  if (avatar.kind === 'photo') {
    return (
      <AvatarCircle
        size={size}
        imageUri={avatar.uri}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }

  return (
    <PresetAvatarView
      avatar={avatar}
      size={size}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
