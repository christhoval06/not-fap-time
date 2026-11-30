import React from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SectionHeader, StatusBadge, SurfaceCard } from '@core/ui';
import { SQUAD_CAPACITY } from '@features/groups/domain/entities/Squad';
import { RankingsState } from './RankingsState';
import { useSquadRankings } from '../hooks/useSquadRankings';

export function SquadRankings({
  openSquad,
}: {
  openSquad: (id: string) => void;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const rankings = useSquadRankings();
  return (
    <FlatList
      data={rankings.data ?? []}
      keyExtractor={squad => squad.id}
      refreshing={rankings.refreshing}
      onRefresh={rankings.refresh}
      contentContainerStyle={{
        gap: theme.spacing.sm,
        paddingBottom: theme.spacing.lg,
      }}
      ListHeaderComponent={<SectionHeader title={t('squads.ranking.title')} />}
      ListEmptyComponent={
        <RankingsState
          state={
            rankings.loading ? 'loading' : rankings.error ? 'error' : 'empty'
          }
          message={t(
            rankings.error
              ? `squads.errors.${rankings.error}`
              : 'squads.ranking.empty',
          )}
          onPress={rankings.error ? () => void rankings.refresh() : undefined}
        />
      }
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => openSquad(item.id)}
        >
          <SurfaceCard
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
            }}
          >
            <StatusBadge
              label={t('squads.ranking.rank', { rank: index + 1 })}
              tone="streak"
            />
            <View style={{ flex: 1, gap: theme.spacing.xs }}>
              <Text
                style={[
                  theme.typography.h3,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {item.name}
              </Text>
              <StatusBadge
                label={t(`squads.focus.${item.focusArea}`)}
                tone="primary"
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('squads.capacity', {
                  count: item.memberCount,
                  capacity: SQUAD_CAPACITY,
                })}
              </Text>
            </View>
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: theme.colors.streak },
              ]}
            >
              {t('squads.stats.days', { count: item.avgStreak })}
            </Text>
          </SurfaceCard>
        </Pressable>
      )}
    />
  );
}
