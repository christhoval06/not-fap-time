import React, { useState } from 'react';
import { Text } from 'react-native';
import {
  AlarmClock,
  Bell,
  BellOff,
  BellRing,
  Clock,
  Music,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SettingsGroup, SettingsRow, ToggleRow } from '@core/ui';
import { formatReminderTime } from '../hooks/formatReminderTime';
import {
  TestNotificationState,
  useReminderSettings,
} from '../hooks/useReminderSettings';
import { ReminderTimeModal } from './ReminderTimeModal';

const TEST_SUBTITLE_KEYS: Record<
  NonNullable<TestNotificationState> | 'idle',
  string
> = {
  idle: 'reminders.settings.testDesc',
  sending: 'reminders.settings.testDesc',
  sent: 'reminders.settings.testSent',
  soundDisabled: 'reminders.settings.testSoundDisabled',
  permissionDenied: 'reminders.settings.testDenied',
  error: 'reminders.settings.testError',
};

/** "Reminders" section of Settings: daily check-in reminder on/off and its time. */
export function ReminderSettingsGroup(): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const {
    settings,
    permissionDenied,
    mayArriveLate,
    openOnTimeSettings,
    error,
    setEnabled,
    setTime,
    setSoundEnabled,
    testState,
    sendTest,
    openSystemSettings,
  } = useReminderSettings();
  const [pickerOpen, setPickerOpen] = useState(false);
  const iconColor = theme.colors.textSecondary;
  const time = formatReminderTime(settings.hour, settings.minute, i18n.language);

  return (
    <>
      <SettingsGroup
        title={t('reminders.settings.title')}
        footer={t('reminders.settings.footer')}
      >
        <ToggleRow
          icon={<Bell color={iconColor} size={18} />}
          title={t('reminders.settings.daily')}
          subtitle={t('reminders.settings.dailyDesc')}
          value={settings.enabled}
          onValueChange={setEnabled}
        />
        <SettingsRow
          icon={<Clock color={iconColor} size={18} />}
          title={t('reminders.settings.time')}
          accessibilityLabel={t('reminders.settings.timeA11y', { time })}
          accessibilityHint={t('reminders.settings.timeHint')}
          onPress={() => setPickerOpen(true)}
          disabled={!settings.enabled}
          trailing={
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: theme.colors.primary },
              ]}
            >
              {time}
            </Text>
          }
        />
        {mayArriveLate ? (
          <SettingsRow
            icon={<AlarmClock color={theme.colors.reset} size={18} />}
            title={t('reminders.settings.exactTitle')}
            subtitle={t('reminders.settings.exactDesc')}
            onPress={openOnTimeSettings}
          />
        ) : null}
        <ToggleRow
          icon={<Music color={iconColor} size={18} />}
          title={t('reminders.settings.sound')}
          subtitle={t('reminders.settings.soundDesc')}
          value={settings.soundEnabled}
          onValueChange={setSoundEnabled}
        />
        <SettingsRow
          icon={<BellRing color={iconColor} size={18} />}
          title={t('reminders.settings.test')}
          subtitle={t(TEST_SUBTITLE_KEYS[testState ?? 'idle'])}
          onPress={() => void sendTest()}
          disabled={testState === 'sending'}
        />
        {permissionDenied || testState === 'permissionDenied' ? (
          <SettingsRow
            icon={<BellOff color={theme.colors.reset} size={18} />}
            title={t('reminders.settings.permissionOff')}
            subtitle={t('reminders.settings.permissionOffDesc')}
            onPress={openSystemSettings}
          />
        ) : null}
        {testState === 'soundDisabled' ? (
          <SettingsRow
            title={t('reminders.settings.openSoundSettings')}
            onPress={openSystemSettings}
          />
        ) : null}
      </SettingsGroup>
      {error ? (
        <Text
          accessibilityRole="alert"
          style={[theme.typography.caption, { color: theme.colors.reset }]}
        >
          {t('settings.saveError')}
        </Text>
      ) : null}
      <ReminderTimeModal
        visible={pickerOpen}
        selectedHour={settings.hour}
        onSelect={hour => {
          setPickerOpen(false);
          setTime(hour, 0);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}
