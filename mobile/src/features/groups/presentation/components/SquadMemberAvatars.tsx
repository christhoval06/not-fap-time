import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PresetAvatarView, StatusBadge } from '@core/ui';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';
import {
  SQUAD_AVATAR_LIMIT,
  SquadMemberAvatar,
} from '../../domain/entities/Squad';

interface Props {
  memberIds: string[];
  avatars: SquadMemberAvatar[];
}

export function SquadMemberAvatars({ memberIds, avatars }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const more = memberIds.length - SQUAD_AVATAR_LIMIT;
  return (
    <View
      accessible
      accessibilityLabel={t('groups.memberCount', { count: memberIds.length })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.xs,
      }}
    >
      {memberIds.slice(0, SQUAD_AVATAR_LIMIT).map(uid => (
        <PresetAvatarView
          key={uid}
          avatar={
            avatars.find(item => item.uid === uid)?.avatar ?? DEFAULT_AVATAR
          }
          size={theme.spacing.xl}
        />
      ))}
      {more > 0 ? (
        <StatusBadge label={t('squads.moreMembers', { count: more })} />
      ) : null}
    </View>
  );
}
