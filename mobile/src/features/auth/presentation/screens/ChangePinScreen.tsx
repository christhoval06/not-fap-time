import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, KeyRound, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, IconButton } from '@core/ui';
import { PIN_LENGTH } from '@features/auth/domain/entities/AppPin';
import { PinDots } from '../components/PinDots';
import { PinKeypad } from '../components/PinKeypad';
import { useChangePin } from '../hooks/useChangePin';

const ICON_HALO = 88;

export function ChangePinScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { step, entry, error, errorCount, pressDigit, deleteDigit } =
    useChangePin();
  const done = step === 'done';
  const Icon = done ? ShieldCheck : KeyRound;
  const accent = done ? theme.colors.primary : theme.colors.streak;

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.xl,
        },
      ]}
    >
      <View style={styles.topBar}>
        <IconButton
          onPress={() => navigation.goBack()}
          accessibilityLabel={t('settings.back')}
          icon={<ChevronLeft color={theme.colors.textPrimary} size={22} />}
        />
      </View>

      <View style={styles.header}>
        <View
          style={[
            styles.halo,
            { backgroundColor: `${accent}14`, borderColor: `${accent}33` },
          ]}
        >
          <Icon color={accent} size={34} />
        </View>
        <Text
          accessibilityRole="header"
          style={[
            theme.typography.h1,
            styles.centered,
            { color: theme.colors.textPrimary, marginTop: theme.spacing.lg },
          ]}
        >
          {t(`changePin.${step}.title`)}
        </Text>
        <Text
          style={[
            theme.typography.body,
            styles.centered,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          {t(`changePin.${step}.subtitle`)}
        </Text>

        {done ? null : (
          <>
            <View style={{ marginTop: theme.spacing.xl }}>
              <PinDots
                length={PIN_LENGTH}
                filled={entry.length}
                hasError={error !== null}
                shakeKey={errorCount}
                accessibilityLabel={t('pinLock.dotsA11y', {
                  count: entry.length,
                  total: PIN_LENGTH,
                })}
              />
            </View>
            <Text
              accessibilityLiveRegion="polite"
              style={[
                theme.typography.caption,
                styles.centered,
                {
                  color: theme.colors.reset,
                  marginTop: theme.spacing.md,
                  opacity: error ? 1 : 0,
                },
              ]}
            >
              {error ? t(`changePin.errors.${error}`) : ' '}
            </Text>
          </>
        )}
      </View>

      {done ? (
        <AppButton label={t('changePin.doneButton')} onPress={() => navigation.goBack()} />
      ) : (
        <PinKeypad
          onDigit={pressDigit}
          onDelete={deleteDigit}
          canDelete={entry.length > 0}
          deleteLabel={t('pinLock.delete')}
          biometricLabel={t('pinLock.useBiometrics')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row' },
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
