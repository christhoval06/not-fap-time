import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppWindow,
  Check,
  Download,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Moon,
  Phone,
  Sun,
  Vibrate,
  VenetianMask,
  Volume2,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ThemeId, useTheme } from '@core/theme';
import { SettingsGroup, SettingsRow, StatusBadge, ToggleRow } from '@core/ui';
import { ReminderSettingsGroup } from '@features/reminders/presentation/components/ReminderSettingsGroup';
import { LanguageSettingsGroup } from '../components/LanguageSettingsGroup';
import { SettingsHeader } from '../components/SettingsHeader';
import type { ProfileStackParamList } from '@core/navigation/ProfileStack';
import { THEME_OPTIONS, useSettings } from '../hooks/useSettings';

const THEME_ICONS: Record<ThemeId, typeof Moon> = {
  kineticDark: Moon,
  kineticLight: Sun,
  stealth: VenetianMask,
};

export function SettingsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp<ProfileStackParamList>>();
  const {
    themeId,
    selectTheme,
    themeSaving,
    preferences,
    saveFailed,
    toggle,
    callCrisisLine,
  } = useSettings(t('profile.help.crisisPhone'));
  const iconColor = theme.colors.textSecondary;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.xl,
          gap: theme.spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <SettingsHeader
          title={t('settings.title')}
          backLabel={t('settings.back')}
          onBack={() => navigation.goBack()}
        />

        {saveFailed ? (
          <Text
            accessibilityRole="alert"
            style={[theme.typography.caption, { color: theme.colors.reset }]}
          >
            {t('settings.saveError')}
          </Text>
        ) : null}

        <SettingsGroup title={t('settings.security.title')}>
          <ToggleRow
            icon={<LockKeyhole color={iconColor} size={18} />}
            title={t('settings.security.appLock')}
            subtitle={t('settings.security.appLockDesc')}
            value={preferences.appLockEnabled}
            onValueChange={toggle('appLockEnabled')}
          />
          <SettingsRow
            icon={<KeyRound color={iconColor} size={18} />}
            title={t('settings.security.changePin')}
            subtitle={t('settings.security.changePinDesc')}
            onPress={() => navigation.navigate('ChangePin')}
          />
          <ToggleRow
            icon={<Fingerprint color={iconColor} size={18} />}
            title={t('settings.security.biometric')}
            subtitle={
              preferences.appLockEnabled
                ? t('settings.security.biometricDesc')
                : t('settings.security.biometricNeedsLock')
            }
            value={preferences.biometricEnabled}
            onValueChange={toggle('biometricEnabled')}
            disabled={!preferences.appLockEnabled}
          />
          <ToggleRow
            icon={<AppWindow color={iconColor} size={18} />}
            title={t('settings.security.hideSwitcher')}
            subtitle={t('settings.security.hideSwitcherDesc')}
            value={preferences.hideInAppSwitcher}
            onValueChange={toggle('hideInAppSwitcher')}
          />
        </SettingsGroup>

        <ReminderSettingsGroup />

        <SettingsGroup
          title={t('settings.appearance.title')}
          footer={t('settings.appearance.footer')}
        >
          {THEME_OPTIONS.map(id => {
            const Icon = THEME_ICONS[id];
            const selected = id === themeId;
            return (
              <SettingsRow
                key={id}
                icon={<Icon color={iconColor} size={18} />}
                title={t(`theme.${id}`)}
                subtitle={t(`settings.appearance.${id}Desc`)}
                onPress={() => selectTheme(id)}
                disabled={themeSaving}
                accessibilityRole="radio"
                selected={selected}
                trailing={
                  selected ? (
                    <Check color={theme.colors.primary} size={20} />
                  ) : undefined
                }
                showChevron={false}
              />
            );
          })}
        </SettingsGroup>

        <LanguageSettingsGroup />

        <SettingsGroup title={t('settings.feedback.title')}>
          <ToggleRow
            icon={<Vibrate color={iconColor} size={18} />}
            title={t('settings.feedback.haptics')}
            subtitle={t('settings.feedback.hapticsDesc')}
            value={preferences.hapticsEnabled}
            onValueChange={toggle('hapticsEnabled')}
          />
          <ToggleRow
            icon={<Volume2 color={iconColor} size={18} />}
            title={t('settings.feedback.sound')}
            subtitle={t('settings.feedback.soundDesc')}
            value={preferences.soundEnabled}
            onValueChange={toggle('soundEnabled')}
          />
        </SettingsGroup>

        <SettingsGroup
          title={t('settings.data.title')}
          footer={t('settings.data.footer')}
        >
          <SettingsRow
            icon={<Download color={iconColor} size={18} />}
            title={t('settings.data.export')}
            subtitle={t('settings.data.exportDesc')}
            trailing={<StatusBadge label={t('settings.data.soon')} />}
            disabled
          />
        </SettingsGroup>

        <SettingsGroup title={t('settings.support.title')}>
          <SettingsRow
            icon={<Phone color={iconColor} size={18} />}
            title={t('settings.support.crisis')}
            subtitle={t('settings.support.crisisDesc')}
            accessibilityHint={t('profile.help.crisisHint', {
              phone: t('profile.help.crisisPhone'),
            })}
            onPress={callCrisisLine}
          />
        </SettingsGroup>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
