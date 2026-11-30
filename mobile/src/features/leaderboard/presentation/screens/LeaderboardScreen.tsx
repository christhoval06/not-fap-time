import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AppHeader,
  SectionHeader,
  SkeletonGroup,
  SkeletonListItem,
  SurfaceCard,
} from '@core/ui';
import { LeaderboardEntry } from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { LeaderboardRow } from '../components/LeaderboardRow';
import { useLeaderboard } from '../hooks/useLeaderboard';

const renderSeparator = () => <View style={styles.separator} />;

export function LeaderboardScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const { entries, loading, error, refresh, silentRefresh } = useLeaderboard();
  const [sosVisible, setSosVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void silentRefresh();
    }, [silentRefresh]),
  );

  const currentUserEntry = useMemo(
    () => entries.find((item) => item.isCurrentUser) ?? null,
    [entries],
  );

  const renderItem = useCallback(
    ({ item }: { item: LeaderboardEntry }) => <LeaderboardRow entry={item} />,
    [],
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingHorizontal: theme.spacing.md,
        },
      ]}
    >
      <AppHeader
        title={t('header.title')}
        trailingAccessibilityLabel={t('tabs.profile')}
        sosLabel={t('header.urgeSos')}
        onPressSos={() => setSosVisible(true)}
        onPressProfile={() => navigation.navigate('Profile')}
      />

      <View style={{ marginVertical: theme.spacing.sm }}>
        <SectionHeader title={t('leaderboard.title')} />
      </View>

      {loading ? (
        <SkeletonGroup
          accessibilityLabel={t('leaderboard.loading')}
          style={{ gap: theme.spacing.xs }}
        >
          {Array.from({ length: 8 }, (_, index) => (
            <React.Fragment key={index}>
              <SkeletonListItem avatarSize={36} trailing={true} />
            </React.Fragment>
          ))}
        </SkeletonGroup>
      ) : error ? (
        <SurfaceCard style={styles.centerCard}>
          <Text style={[theme.typography.body, { color: theme.colors.reset }]}>
            {error}
          </Text>
          <AppButton label={t('leaderboard.retry')} onPress={() => void refresh()} />
        </SurfaceCard>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.uid}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: theme.spacing.lg }}
          ListEmptyComponent={
            <SurfaceCard style={styles.centerCard}>
              <Text
                style={[
                  theme.typography.body,
                  styles.centeredText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('leaderboard.empty')}
              </Text>
            </SurfaceCard>
          }
        />
      )}

      {currentUserEntry ? (
        <View
          style={[
            styles.stickyFooter,
            {
              borderTopColor: theme.colors.border,
              backgroundColor: theme.colors.background,
              paddingVertical: theme.spacing.sm,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.micro,
              styles.upper,
              { color: theme.colors.textMuted, marginBottom: 4 },
            ]}
          >
            {t('leaderboard.yourRank')}
          </Text>
          <LeaderboardRow entry={currentUserEntry} />
        </View>
      ) : null}

      <SosBreathingModal
        visible={sosVisible}
        onClose={() => setSosVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerCard: { alignItems: 'center', gap: 12, padding: 20 },
  centeredText: { textAlign: 'center' },
  separator: { height: 8 },
  stickyFooter: { borderTopWidth: 1 },
  upper: { textTransform: 'uppercase', letterSpacing: 0.7 },
});
