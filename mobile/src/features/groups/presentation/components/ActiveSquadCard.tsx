import React from 'react';
import { I18nManager, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, StatusBadge, SurfaceCard } from '@core/ui';
import { Group } from '../../domain/entities/Group';
import { SQUAD_CAPACITY } from '../../domain/entities/Squad';
import { useSquadMemberDetails } from '../hooks/useSquadMemberDetails';
import { SquadMemberAvatars } from './SquadMemberAvatars';
import { SquadMetricsRow } from './SquadMetricsRow';
import { SquadSprintProgress } from './SquadSprintProgress';

interface Props {
  group: Group;
  onOpen: () => void;
  onManage?: () => void;
}

export function ActiveSquadCard({ group, onOpen, onManage }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const details = useSquadMemberDetails(group);
  const listing = details?.listing.ok ? details.listing.data : undefined;
  const stats = details?.stats.ok ? details.stats.data : undefined;
  const avatars = details?.avatars.ok ? details.avatars.data : [];
  const Chevron = I18nManager.isRTL ? ChevronLeft : ChevronRight;
  return (
    <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: theme.spacing.xs,
        }}
      >
        <StatusBadge label={group.name} tone="primary" />
        <StatusBadge
          label={t('squads.encryption.badge')}
          tone="streak"
          leading={<Lock color={theme.colors.streak} size={theme.radii.md} />}
          outlined
        />
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t('squads.capacity', {
            count: group.memberIds.length,
            capacity: SQUAD_CAPACITY,
          })}
        </Text>
      </View>
      {listing?.description ? (
        <Text
          style={[theme.typography.body, { color: theme.colors.textSecondary }]}
        >
          {listing.description}
        </Text>
      ) : null}
      {group.sprint ? <SquadSprintProgress sprint={group.sprint} /> : null}
      <SquadMetricsRow
        {...stats}
        memberCount={group.memberIds.length}
        unavailable={details?.stats.ok === false}
        showPending
      />
      <SquadMemberAvatars memberIds={group.memberIds} avatars={avatars} />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {onManage ? (
          <AppButton
            label={t('squads.manage')}
            variant="secondary"
            onPress={onManage}
          />
        ) : null}
        <AppButton
          label={t('squads.enterRoom')}
          trailing={
            <Chevron size={theme.spacing.md} color={theme.colors.onPrimary} />
          }
          onPress={onOpen}
        />
      </View>
    </SurfaceCard>
  );
}
