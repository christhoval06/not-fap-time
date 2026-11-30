import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, FileEdit } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, StatusBadge, SurfaceCard } from '@core/ui';
import { CalendarLog } from '@features/calendar/domain/entities/CalendarLog';

interface DailyReflectionCardProps {
  dateKey: string;
  log?: CalendarLog;
  onPressAddNote: () => void;
}

export function DailyReflectionCard({
  dateKey,
  log,
  onPressAddNote,
}: DailyReflectionCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const isReset = log?.status === 'reset';

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <CheckCircle2
            color={isReset ? theme.colors.reset : theme.colors.streak}
            size={18}
          />
          <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
            {dateKey}
          </Text>
        </View>
        <StatusBadge
          label={isReset ? t('calendar.loggedSlip') : t('calendar.cleanFocused')}
          tone={isReset ? 'reset' : 'streak'}
          outlined
        />
      </View>

      <SurfaceCard elevated style={{ gap: theme.spacing.xs }}>
        <Text
          style={[
            theme.typography.micro,
            styles.uppercase,
            { color: theme.colors.textMuted },
          ]}
        >
          {t('calendar.reflectionHeader')}
        </Text>
        <Text
          style={[
            theme.typography.body,
            {
              color: log?.note
                ? theme.colors.textPrimary
                : theme.colors.textSecondary,
              fontStyle: log?.note ? 'italic' : 'normal',
            },
          ]}
        >
          {log?.note ? `"${log.note}"` : t('calendar.noReflection')}
        </Text>
      </SurfaceCard>

      <AppButton
        label={t('calendar.addReflectionCta')}
        onPress={onPressAddNote}
        leading={<FileEdit color={theme.colors.onPrimary} size={16} />}
      />
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  uppercase: { textTransform: 'uppercase', letterSpacing: 0.7 },
});
