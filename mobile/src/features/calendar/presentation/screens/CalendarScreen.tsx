import React, { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { useTheme } from '@core/theme';
import { AppButton, AppHeader, SurfaceCard } from '@core/ui';
import { MonthGridSkeleton } from '../components/MonthGridSkeleton';
import { useStreak } from '@features/streak/presentation/hooks/useStreak';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { CalendarSummaryRow } from '../components/CalendarSummaryRow';
import { DailyReflectionCard } from '../components/DailyReflectionCard';
import { MonthGrid } from '../components/MonthGrid';
import { TriggerInsightsCard } from '../components/TriggerInsightsCard';
import { useCalendar } from '../hooks/useCalendar';

export function CalendarScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList>>();

  const { streak } = useStreak();
  const {
    year,
    monthIndex,
    selectedDateKey,
    logs,
    insights,
    loading,
    savingNote,
    error,
    selectDate,
    goToPrevMonth,
    goToNextMonth,
    refresh,
    silentRefresh,
    saveReflection,
  } = useCalendar();

  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [draftNote, setDraftNote] = useState('');
  const [sosVisible, setSosVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void silentRefresh();
    }, [silentRefresh]),
  );

  const monthLabel = useMemo(() => {
    const date = new Date(year, monthIndex, 1);
    return new Intl.DateTimeFormat(i18n.language, {
      month: 'long',
      year: 'numeric',
    }).format(date);
  }, [year, monthIndex, i18n.language]);

  const successRate = useMemo(() => {
    const values = Object.values(logs);
    if (values.length === 0) {
      return 100;
    }
    const clean = values.filter((l) => l.status === 'clean').length;
    return Math.round((clean / values.length) * 100);
  }, [logs]);

  const selectedLog = logs[selectedDateKey];

  const openNoteModal = () => {
    setDraftNote(selectedLog?.note ?? '');
    setNoteModalVisible(true);
  };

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

        <SurfaceCard style={styles.monthBar}>
          <View style={styles.monthTitleRow}>
            <Calendar color={theme.colors.primary} size={18} />
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
              {monthLabel}
            </Text>
          </View>
          <View style={[styles.navGroup, { gap: theme.spacing.xs }]}>
            <Pressable
              onPress={goToPrevMonth}
              hitSlop={10}
              style={[
                styles.navBtn,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <ChevronLeft color={theme.colors.textPrimary} size={18} />
            </Pressable>
            <Pressable
              onPress={goToNextMonth}
              hitSlop={10}
              style={[
                styles.navBtn,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <ChevronRight color={theme.colors.textPrimary} size={18} />
            </Pressable>
          </View>
        </SurfaceCard>

        <CalendarSummaryRow
          currentDays={streak?.currentDays ?? 0}
          bestDays={streak?.bestDays ?? 0}
          successRate={successRate}
        />

        <SurfaceCard style={{ gap: theme.spacing.md }}>
          {loading ? (
            <MonthGridSkeleton accessibilityLabel={t('calendar.loading')} />
          ) : error ? (
            <View style={[styles.stateBox, { gap: theme.spacing.sm }]}>
              <Text style={[theme.typography.body, { color: theme.colors.reset }]}>
                {error}
              </Text>
              <AppButton label={t('calendar.retry')} onPress={() => void refresh()} />
            </View>
          ) : (
            <MonthGrid
              year={year}
              monthIndex={monthIndex}
              logs={logs}
              selectedDateKey={selectedDateKey}
              onSelectDate={selectDate}
            />
          )}

          <View style={[styles.legendRow, { gap: theme.spacing.md }]}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.streak }]} />
              <Text style={[theme.typography.micro, { color: theme.colors.textSecondary }]}>
                {t('calendar.legendClean')}
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.reset }]} />
              <Text style={[theme.typography.micro, { color: theme.colors.textSecondary }]}>
                {t('calendar.legendReset')}
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.milestone }]} />
              <Text style={[theme.typography.micro, { color: theme.colors.textSecondary }]}>
                {t('calendar.legendMilestone')}
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.dot,
                  { borderWidth: 2, borderColor: theme.colors.primary },
                ]}
              />
              <Text style={[theme.typography.micro, { color: theme.colors.textSecondary }]}>
                {t('calendar.legendToday')}
              </Text>
            </View>
          </View>
        </SurfaceCard>

        <DailyReflectionCard
          dateKey={selectedDateKey}
          log={selectedLog}
          onPressAddNote={openNoteModal}
        />

        <TriggerInsightsCard insights={insights} />
      </ScrollView>

      <Modal
        visible={noteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
              {t('calendar.reflectionModalTitle')}
            </Text>
            <TextInput
              value={draftNote}
              onChangeText={setDraftNote}
              placeholder={t('calendar.reflectionPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              multiline
              style={[
                theme.typography.body,
                styles.input,
                {
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.md,
                  padding: theme.spacing.sm,
                },
              ]}
            />
            <View style={[styles.modalActions, { gap: theme.spacing.sm }]}>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('streak.cancel')}
                  variant="secondary"
                  onPress={() => setNoteModalVisible(false)}
                />
              </View>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('calendar.saveReflection')}
                  disabled={savingNote}
                  onPress={() => {
                    void saveReflection(draftNote).then(() => {
                      setNoteModalVisible(false);
                    });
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
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  monthTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navGroup: { flexDirection: 'row' },
  navBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBox: { height: 220, alignItems: 'center', justifyContent: 'center' },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  input: {
    minHeight: 100,
    borderWidth: 1,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row' },
  flexOne: { flex: 1 },
});
