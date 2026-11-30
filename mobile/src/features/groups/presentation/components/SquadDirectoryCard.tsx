import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';
import { SQUAD_CAPACITY, SquadListing } from '../../domain/entities/Squad';
import type { useSquadMembership } from '../hooks/useSquadMembership';
import { SquadMetricsRow } from './SquadMetricsRow';
import { SquadProfileSummary } from './SquadProfileSummary';
import { SquadSprintProgress } from './SquadSprintProgress';
import { SquadFeedback } from './SquadStateCard';

interface Props {
  squad: SquadListing;
  membership: ReturnType<typeof useSquadMembership>;
  showError?: boolean;
  openRoom: (id: string, name: string) => void;
}

export function SquadDirectoryCard({
  squad,
  membership,
  openRoom,
  showError = true,
}: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const state = membership.state(squad.id);
  const error = membership.error(squad.id);
  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <Text
          style={[
            theme.typography.h2,
            { flexShrink: 1, color: theme.colors.textPrimary },
          ]}
        >
          {squad.name}
        </Text>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t('squads.capacity', {
            count: squad.memberCount,
            capacity: SQUAD_CAPACITY,
          })}
        </Text>
      </View>
      <SquadProfileSummary {...squad} />
      {squad.sprint ? <SquadSprintProgress sprint={squad.sprint} /> : null}
      <SquadMetricsRow {...squad} />
      {showError && error ? <SquadFeedback error={error} /> : null}
      <AppButton
        label={t(`squads.join.${state}`)}
        accessibilityLabel={
          state === 'requested' ? t('squads.join.cancel') : undefined
        }
        variant={state === 'requested' ? 'secondary' : 'primary'}
        disabled={membership.disabled(squad.id)}
        busy={membership.busyIds.has(squad.id)}
        onPress={() =>
          state === 'member'
            ? openRoom(squad.id, squad.name)
            : void membership.toggle(squad)
        }
      />
    </SurfaceCard>
  );
}
