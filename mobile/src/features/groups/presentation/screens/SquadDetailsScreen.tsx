import React from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { RanksStackParamList } from '@core/navigation/RanksStack';
import { useTheme } from '@core/theme';
import { SquadDirectoryCard } from '../components/SquadDirectoryCard';
import { SquadStateCard } from '../components/SquadStateCard';
import { useSquadDetails } from '../hooks/useSquadDetails';

export function SquadDetailsScreen({
  route,
}: NativeStackScreenProps<RanksStackParamList, 'SquadDetails'>) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const page = useSquadDetails(route.params.groupId);
  const { data, loading, error } = page.details;
  const membershipError = page.groupsError
    ? 'unavailable'
    : page.membership.error(route.params.groupId);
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
      contentContainerStyle={{
        gap: theme.spacing.md,
        padding: theme.spacing.md,
      }}
    >
      {data ? (
        <SquadDirectoryCard
          squad={data}
          showError={false}
          membership={page.membership}
          openRoom={page.openRoom}
        />
      ) : (
        <SquadStateCard
          loading={loading}
          error={error}
          empty={t('squads.errors.notPublic')}
          onRetry={page.refresh}
        />
      )}
      {membershipError ? (
        <SquadStateCard error={membershipError} onRetry={page.refresh} />
      ) : null}
    </ScrollView>
  );
}
