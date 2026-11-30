import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PIN_LENGTH } from '@features/auth/domain/entities/AppPin';
import { PinDots } from '../components/PinDots';
import { PinKeypad } from '../components/PinKeypad';
import { useBiometricUnlock } from '../hooks/useBiometricUnlock';
import { usePinEntry } from '../hooks/usePinEntry';
import { useStoredPin } from '../hooks/useStoredPin';

interface PinLockScreenProps {
  biometricEnabled?: boolean;
  onUnlock: () => void;
}

const ICON_HALO = 88;

export function PinLockScreen({
  biometricEnabled = true,
  onUnlock,
}: PinLockScreenProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const expectedPin = useStoredPin();
  const { pin, errorCount, hasError, pressDigit, deleteDigit } = usePinEntry(
    onUnlock,
    expectedPin,
  );
  const biometric = useBiometricUnlock(
    biometricEnabled,
    t('pinLock.biometricReason'),
    onUnlock,
  );

  const subtitle = biometric.available
    ? t('pinLock.subtitleBiometric')
    : t('pinLock.subtitle');

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.xl,
        },
      ]}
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
          <Lock color={theme.colors.streak} size={34} />
        </View>
        <Text
          accessibilityRole="header"
          style={[
            theme.typography.h1,
            { color: theme.colors.textPrimary, marginTop: theme.spacing.lg },
          ]}
        >
          {t('pinLock.title')}
        </Text>
        <Text
          style={[
            theme.typography.body,
            styles.centered,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          {subtitle}
        </Text>

        <View style={{ marginTop: theme.spacing.xl }}>
          <PinDots
            length={PIN_LENGTH}
            filled={pin.length}
            hasError={hasError}
            shakeKey={errorCount}
            accessibilityLabel={t('pinLock.dotsA11y', {
              count: pin.length,
              total: PIN_LENGTH,
            })}
          />
        </View>

        <Text
          accessibilityLiveRegion="polite"
          style={[
            theme.typography.caption,
            {
              color: theme.colors.reset,
              marginTop: theme.spacing.md,
              opacity: hasError ? 1 : 0,
            },
          ]}
        >
          {t('pinLock.wrongPin')}
        </Text>
      </View>

      <PinKeypad
        onDigit={pressDigit}
        onDelete={deleteDigit}
        onBiometric={
          biometric.available ? () => void biometric.prompt() : undefined
        }
        canDelete={pin.length > 0}
        deleteLabel={t('pinLock.delete')}
        biometricLabel={t('pinLock.useBiometrics')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between' },
  header: { alignItems: 'center' },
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
