import React from 'react';
import { RefreshControl, ScrollView, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { useTheme } from '@core/theme';
import { AppButton, SectionHeader, SurfaceCard } from '@core/ui';
import { SQUAD_CAPACITY } from '../../domain/entities/Squad';
import { IncomingSquadRequests } from '../components/IncomingSquadRequests';
import { InviteModal } from '../components/InviteModal';
import { ManageSquadSprint } from '../components/ManageSquadSprint';
import { SquadListingForm } from '../components/SquadListingForm';
import { SquadProfileSummary } from '../components/SquadProfileSummary';
import { SquadFeedback, SquadStateCard } from '../components/SquadStateCard';
import { useManageSquad } from '../hooks/useManageSquad';

export function ManageSquadScreen({
  route,
}: NativeStackScreenProps<GroupsStackParamList, 'ManageSquad'>) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const page = useManageSquad(route.params.groupId);
  const { data, loading, error, refresh } = page.details;
  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
          progressBackgroundColor={theme.colors.surface}
          refreshing={page.refreshing}
          onRefresh={page.refresh}
        />
      }
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        gap: theme.spacing.md,
        padding: theme.spacing.md,
      }}
    >
      {data ? (
        <>
          <SurfaceCard style={{ gap: theme.spacing.sm }}>
            <Text
              style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
            >
              {data.group.name}
            </Text>
            <SectionHeader
              title={t(
                data.listing
                  ? 'squads.listing.public'
                  : 'squads.listing.private',
              )}
              trailingLabel={t('squads.capacity', {
                count: data.group.memberIds.length,
                capacity: SQUAD_CAPACITY,
              })}
            />
            {!data.owner && data.listing ? (
              <SquadProfileSummary {...data.listing} />
            ) : null}
          </SurfaceCard>
          {page.error ? <SquadFeedback error={page.error} /> : null}
          {data.owner ? <SquadListingForm page={page} /> : null}
          <ManageSquadSprint
            sprint={data.group.sprint ?? null}
            busy={page.busy}
            onSet={
              data.owner ? length => void page.setSprint(length) : undefined
            }
          />
          {data.owner ? (
            <>
              <IncomingSquadRequests page={page} />
              <AppButton
                label={t('chat.invite.cta')}
                variant="secondary"
                onPress={() => page.setInviteVisible(true)}
              />
              <InviteModal
                groupId={data.group.id}
                visible={page.inviteVisible}
                onClose={() => page.setInviteVisible(false)}
              />
            </>
          ) : null}
        </>
      ) : (
        <SquadStateCard
          loading={loading}
          error={error}
          onRetry={() => void refresh()}
        />
      )}
    </ScrollView>
  );
}
