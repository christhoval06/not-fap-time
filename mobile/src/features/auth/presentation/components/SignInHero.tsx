import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';

const HALO = 80;

export function SignInHero(): React.JSX.Element {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { t } = useTranslation();

  return (
    <View style={[styles.center, { gap: spacing.xs }]}>
      <View
        style={[
          styles.halo,
          {
            backgroundColor: `${colors.streak}14`,
            borderColor: `${colors.streak}33`,
            marginBottom: spacing.sm,
          },
        ]}
      >
        <ShieldCheck color={colors.streak} size={36} />
      </View>
      <Text
        accessibilityRole="header"
        style={[typography.h1, styles.text, { color: colors.textPrimary }]}
      >
        {t('app.name')}
      </Text>
      <Text style={[typography.body, styles.text, { color: colors.textSecondary }]}>
        {t('auth.signIn.subtitle')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  text: { textAlign: 'center' },
  halo: {
    width: HALO,
    height: HALO,
    borderRadius: HALO / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
