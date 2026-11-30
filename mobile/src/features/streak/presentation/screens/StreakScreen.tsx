import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { useTheme } from '@core/theme';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { AppButton, AppHeader, SurfaceCard } from '@core/ui';
import { DailyAnchorsCard } from '@features/anchors/presentation/components/DailyAnchorsCard';
import { NeuroMetricsGrid } from '../components/NeuroMetricsGrid';
import { QuoteBanner } from '../components/QuoteBanner';
import { StreakHeroCard } from '../components/StreakHeroCard';
import { StreakSkeleton } from '../components/StreakSkeleton';
import { UrgeTriageCard } from '../components/UrgeTriageCard';
import { useStreak } from '../hooks/useStreak';

export function StreakScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList>>();

  const {
    streak,
    loading,
    submitting,
    error,
    isCheckedInToday,
    refresh,
    checkInToday,
    resetStreak,
  } = useStreak();

  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [sosVisible, setSosVisible] = useState(false);


  if (loading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[
          styles.flexOne,
          { backgroundColor: theme.colors.background, padding: theme.spacing.md },
        ]}
      >
        <StreakSkeleton accessibilityLabel={t('streak.loading')} />
      </SafeAreaView>
    );
  }

  const currentDays = streak?.currentDays ?? 0;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.xl,
          gap: theme.spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title={t('header.title')}
          trailingAccessibilityLabel={t('tabs.profile')}
          sosLabel={t('header.urgeSos')}
          onPressSos={() => setSosVisible(true)}
          onPressProfile={() => navigation.navigate('Profile')}
        />

        {error ? (
          <SurfaceCard style={styles.errorBox}>
            <Text style={[theme.typography.body, { color: theme.colors.reset }]}>
              {error}
            </Text>
            <AppButton
              label={t('streak.retry')}
              onPress={() => void refresh()}
            />
          </SurfaceCard>
        ) : (
          <>
            <QuoteBanner />

            <StreakHeroCard days={currentDays} />

            <AppButton
              label={
                isCheckedInToday
                  ? t('streak.checkedIn', { count: currentDays })
                  : t('streak.checkInCta')
              }
              variant={isCheckedInToday ? 'secondary' : 'primary'}
              disabled={isCheckedInToday || submitting}
              onPress={() => void checkInToday()}
              leading={
                isCheckedInToday ? (
                  <CheckCircle2 color={theme.colors.streak} size={18} />
                ) : undefined
              }
            />

            <Pressable
              disabled={submitting}
              onPress={() => setResetModalVisible(true)}
              style={styles.resetLink}
            >
              <Text style={[theme.typography.caption, { color: theme.colors.reset }]}>
                {t('streak.resetCta')}
              </Text>
            </Pressable>

            <UrgeTriageCard onPressBreathe={() => setSosVisible(true)}  />

            <NeuroMetricsGrid days={currentDays} />

            <DailyAnchorsCard />
          </>
        )}
      </ScrollView>

      <Modal
        visible={resetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
              {t('streak.resetTitle')}
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
              {t('streak.resetMessage')}
            </Text>

            <View style={[styles.modalActions, { gap: theme.spacing.sm }]}>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('streak.cancel')}
                  variant="secondary"
                  onPress={() => setResetModalVisible(false)}
                />
              </View>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('streak.resetConfirm')}
                  variant="resetOutline"
                  onPress={() => {
                    setResetModalVisible(false);
                    void resetStreak();
                  }}
                />
              </View>
            </View>
          </SurfaceCard>
        </View>
      </Modal>

      <SosBreathingModal visible={sosVisible} onClose={() => setSosVisible(false)} />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  errorBox: { gap: 12, alignItems: 'center' },
  resetLink: { alignItems: 'center', paddingVertical: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalActions: { flexDirection: 'row' },
  flexOne: { flex: 1 },
});
