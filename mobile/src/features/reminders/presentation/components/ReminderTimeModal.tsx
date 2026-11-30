import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, MIN_TOUCH_TARGET, SurfaceCard } from '@core/ui';
import { formatReminderTime } from '../hooks/formatReminderTime';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

interface ReminderTimeModalProps {
  visible: boolean;
  selectedHour: number;
  onSelect: (hour: number) => void;
  onClose: () => void;
}

export function ReminderTimeModal({
  visible,
  selectedHour,
  onSelect,
  onClose,
}: ReminderTimeModalProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: `${theme.colors.background}E6`,
            padding: theme.spacing.lg,
          },
        ]}
      >
        <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
          >
            {t('reminders.picker.title')}
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('reminders.picker.subtitle')}
          </Text>
          <View
            accessibilityRole="radiogroup"
            style={[styles.grid, { gap: theme.spacing.sm }]}
          >
            {HOURS.map(hour => {
              const selected = hour === selectedHour;
              return (
                <Pressable
                  key={hour}
                  onPress={() => onSelect(hour)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      borderRadius: theme.radii.sm,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primary
                        : pressed
                        ? theme.colors.surfaceElevated
                        : theme.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color: selected
                          ? theme.colors.onPrimary
                          : theme.colors.textPrimary,
                      },
                    ]}
                  >
                    {formatReminderTime(hour, 0, i18n.language)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <AppButton
            label={t('reminders.picker.cancel')}
            variant="secondary"
            onPress={onClose}
          />
        </SurfaceCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
