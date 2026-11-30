import React from 'react';
import { SectionList, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  SectionHeader,
  SkeletonGroup,
  SkeletonListItem,
  SurfaceCard,
} from '@core/ui';
import { useChallenges } from '../hooks/useChallenges';
import { ChallengeCard } from './ChallengeCard';
import { PointsSummaryCard } from './PointsSummaryCard';

export function ChallengesPanel(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const {
    sections,
    points,
    habitPoints,
    loading,
    refreshing,
    error,
    busyIds,
    actionErrorFor,
    refresh,
    join,
    leave,
    markDone,
  } = useChallenges();

  if (loading) {
    return (
      <SkeletonGroup
        accessibilityLabel={t('challenges.loading')}
        style={{ gap: theme.spacing.sm }}
      >
        <SkeletonListItem trailing />
        <SkeletonListItem trailing />
        <SkeletonListItem trailing />
      </SkeletonGroup>
    );
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={challenge => challenge.id}
      contentContainerStyle={{
        gap: theme.spacing.sm,
        paddingBottom: theme.spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
      stickySectionHeadersEnabled={false}
      refreshing={refreshing}
      onRefresh={refresh}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.sm }}>
          <PointsSummaryCard points={points} habitPoints={habitPoints} />
          {error ? (
            <SurfaceCard style={{ gap: theme.spacing.sm }}>
              <Text
                style={[theme.typography.body, { color: theme.colors.reset }]}
              >
                {t('challenges.loadError')}
              </Text>
              <AppButton
                label={t('challenges.retry')}
                onPress={() => void refresh()}
                busy={refreshing}
                disabled={refreshing}
              />
            </SurfaceCard>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        error ? undefined : (
          <SurfaceCard>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t('challenges.empty')}
            </Text>
          </SurfaceCard>
        )
      }
      renderSectionHeader={({ section }) => (
        <SectionHeader
          title={t(`challenges.sections.${section.key}`)}
          description={t(
            section.key === 'daily'
              ? 'challenges.habitNote'
              : 'challenges.verifiedNote',
          )}
        />
      )}
      renderItem={({ item }) => {
        const actionError = actionErrorFor(item.id);
        return (
          <ChallengeCard
            challenge={item}
            busy={busyIds.has(item.id)}
            actionError={
              actionError ? t(`challenges.errors.${actionError}`) : undefined
            }
            onJoin={() => void join(item)}
            onLeave={() => void leave(item)}
            onMarkDone={() => void markDone(item)}
          />
        );
      }}
    />
  );
}
