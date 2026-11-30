import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EyeOff,
  Fingerprint,
  Lock,
  ScanFace,
  Settings2,
  ShieldCheck,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { hapticsService } from '@core/haptics/HapticsService';
import { useTheme } from '@core/theme';
import { AppButton, SettingsGroup, SettingsRow, ToggleRow } from '@core/ui';
import { DEFAULT_APP_PIN } from '@features/auth/domain/entities/AppPin';
import { PinCodeReveal } from '../components/PinCodeReveal';
import { useBiometricAvailability } from '../hooks/useBiometricAvailability';

interface SecurityIntroScreenProps {
  initialBiometricEnabled: boolean;
  /** Called once; the screen is never shown again afterwards. */
  onComplete: (biometricEnabled: boolean) => void;
}

const ICON_HALO = 80;

/**
 * Shown once, right after onboarding: explains the app lock and privacy
 * shield, reveals the default PIN, and lets the user opt into biometrics.
 */
export function SecurityIntroScreen({
  initialBiometricEnabled,
  onComplete,
}: SecurityIntroScreenProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const biometricAvailable = useBiometricAvailability();
  const [biometricOn, setBiometricOn] = useState(initialBiometricEnabled);
  const BiometricIcon = Platform.OS === 'ios' ? ScanFace : Fingerprint;
  const iconColor = theme.colors.streak;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
        }}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.halo,
              {
                backgroundColor: `${theme.colors.streak}14`,
                borderColor: `${theme.colors.streak}33`,
              },
            ]}
          >
            <ShieldCheck color={theme.colors.streak} size={36} />
          </View>
          <Text
            accessibilityRole="header"
            style={[
              theme.typography.h1,
              styles.centered,
              { color: theme.colors.textPrimary, marginTop: theme.spacing.md },
            ]}
          >
            {t('securityIntro.title')}
          </Text>
          <Text
            style={[
              theme.typography.body,
              styles.centered,
              { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
            ]}
          >
            {t('securityIntro.subtitle')}
          </Text>
        </View>

        <PinCodeReveal
          pin={DEFAULT_APP_PIN}
          label={t('securityIntro.pinLabel')}
          warning={t('securityIntro.pinWarning')}
          accessibilityLabel={t('securityIntro.pinA11y', {
            digits: DEFAULT_APP_PIN.split('').join(' '),
          })}
        />

        <SettingsGroup
          title={t('securityIntro.howTitle')}
          footer={t('securityIntro.footer')}
        >
          <SettingsRow
            icon={<Lock color={iconColor} size={18} />}
            title={t('securityIntro.lockTitle')}
            subtitle={t('securityIntro.lockDesc')}
          />
          <SettingsRow
            icon={<EyeOff color={iconColor} size={18} />}
            title={t('securityIntro.shieldTitle')}
            subtitle={t('securityIntro.shieldDesc')}
          />
          {biometricAvailable ? (
            <ToggleRow
              icon={<BiometricIcon color={iconColor} size={18} />}
              title={t('securityIntro.biometricTitle')}
              subtitle={t('securityIntro.biometricDesc')}
              value={biometricOn}
              onValueChange={(next) => {
                hapticsService.selection();
                setBiometricOn(next);
              }}
            />
          ) : null}
          <SettingsRow
            icon={<Settings2 color={iconColor} size={18} />}
            title={t('securityIntro.settingsTitle')}
            subtitle={t('securityIntro.settingsDesc')}
          />
        </SettingsGroup>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
          paddingTop: theme.spacing.sm,
        }}
      >
        <AppButton
          label={t('securityIntro.cta')}
          onPress={() => {
            hapticsService.success();
            onComplete(biometricAvailable ? biometricOn : initialBiometricEnabled);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', paddingTop: 8 },
  halo: {
    width: ICON_HALO,
    height: ICON_HALO,
    borderRadius: ICON_HALO / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
});
