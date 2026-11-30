import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SectionHeader, SurfaceCard } from '@core/ui';
import type { useManageSquad } from '../hooks/useManageSquad';
import { SquadStateCard } from './SquadStateCard';

export function IncomingSquadRequests({
  page,
}: {
  page: ReturnType<typeof useManageSquad>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { incoming } = page;
  const requests = incoming.data ?? [];
  return (
    <>
      <SectionHeader title={t('squads.requests.title')} />
      {requests.length ? (
        requests.map(request => (
          <SurfaceCard key={request.uid} style={{ gap: theme.spacing.sm }}>
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: theme.colors.textPrimary },
              ]}
            >
              {request.handle}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
              }}
            >
              <AppButton
                label={t('squads.requests.approve')}
                disabled={page.busy}
                accessibilityLabel={t('squads.requests.approveHandle', {
                  handle: request.handle,
                })}
                onPress={() => void page.decide(request, true)}
              />
              <AppButton
                label={t('squads.requests.decline')}
                variant="secondary"
                disabled={page.busy}
                accessibilityLabel={t('squads.requests.declineHandle', {
                  handle: request.handle,
                })}
                onPress={() => void page.decide(request, false)}
              />
            </View>
          </SurfaceCard>
        ))
      ) : (
        <SquadStateCard
          loading={incoming.loading}
          error={incoming.error}
          empty={t('squads.requests.empty')}
          onRetry={() => void incoming.refresh()}
        />
      )}
    </>
  );
}
