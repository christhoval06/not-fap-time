import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { HeaderAvatarProvider } from '@core/ui';
import { useCurrentAvatar } from '../hooks/AvatarProvider';
import { AvatarView } from './AvatarView';

/** Feeds the current avatar into every `AppHeader` in the tree. */
export function HeaderAvatarBridge({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { avatar } = useCurrentAvatar();
  const { t } = useTranslation();
  const label = t('profile.avatar.openProfile');

  const value = useMemo(
    () => ({
      render: (size: number) => <AvatarView avatar={avatar} size={size} />,
      accessibilityLabel: label,
    }),
    [avatar, label],
  );

  return <HeaderAvatarProvider value={value}>{children}</HeaderAvatarProvider>;
}
