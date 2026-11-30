import React from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppHeader } from '@core/ui';
import { ActiveSquads } from '../components/ActiveSquads';
import { CommunityActions } from '../components/CommunityActions';
import { CommunityDiscovery } from '../components/CommunityDiscovery';
import { useCommunityScreen } from '../hooks/useCommunityScreen';

export function GroupsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const page = useCommunityScreen();
  return (
    <SafeAreaView
      edges={['top']}
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        paddingHorizontal: theme.spacing.md,
      }}
    >
      <AppHeader
        title={t('header.title')}
        subtitle={t('squads.title')}
        trailingAccessibilityLabel={t('tabs.profile')}
        sosLabel={t('header.urgeSos')}
        onPressSos={() => page.setModal('sos')}
        onPressProfile={page.openProfile}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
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
          paddingVertical: theme.spacing.md,
        }}
      >
        <CommunityDiscovery page={page} />
        <ActiveSquads page={page} />
        <CommunityActions page={page} />
      </ScrollView>
    </SafeAreaView>
  );
}
