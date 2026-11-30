import React from 'react';
import { Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SectionHeader, SurfaceCard } from '@core/ui';
import type { useCommunityScreen } from '../hooks/useCommunityScreen';
import { ActiveSquadCard } from './ActiveSquadCard';
import { SquadStateCard } from './SquadStateCard';

export function ActiveSquads({
  page,
}: {
  page: ReturnType<typeof useCommunityScreen>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { groups, activeGroups: items } = page;
  const primary = items[0];
  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <SectionHeader
          title={t('squads.active.title')}
          trailingLabel={t('squads.active.count', {
            count: groups.groups.length,
          })}
        />
        {primary ? (
          <AppButton
            label={t('squads.manage')}
            variant="secondary"
            onPress={() => page.manage(primary.id)}
          />
        ) : null}
      </View>
      {groups.loading || groups.error || !items.length ? (
        <SquadStateCard
          loading={groups.loading}
          error={groups.error ? 'unavailable' : undefined}
          empty={t('groups.empty')}
          onRetry={page.refresh}
        />
      ) : null}
      {items.map(group => (
        <ActiveSquadCard
          key={group.id}
          group={group}
          onOpen={() => page.openRoom(group.id, group.name)}
          onManage={
            primary?.id !== group.id ? () => page.manage(group.id) : undefined
          }
        />
      ))}
      <SurfaceCard
        style={{
          flexDirection: 'row',
          gap: theme.spacing.sm,
          alignItems: 'center',
        }}
      >
        <Lock color={theme.colors.streak} size={theme.spacing.md} />
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.textPrimary, flexShrink: 1 },
          ]}
        >
          {t('squads.encryption.note')}
        </Text>
      </SurfaceCard>
    </>
  );
}
