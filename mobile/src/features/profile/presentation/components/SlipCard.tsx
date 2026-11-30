import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';

interface SlipCardProps {
  onPress: () => void;
  disabled?: boolean;
}

/** Neutral, low-key styling on purpose: logging a slip is routine, not an alarm. */
export function SlipCard({
  onPress,
  disabled = false,
}: SlipCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={[styles.row, { gap: theme.spacing.md }]}>
        <RotateCcw color={theme.colors.textSecondary} size={20} />
        <View style={[styles.flex, { gap: theme.spacing.xs }]}>
          <Text
            style={[theme.typography.h3, { color: theme.colors.textPrimary }]}
          >
            {t('profile.slip.title')}
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('profile.slip.body')}
          </Text>
        </View>
      </View>
      <AppButton
        label={t('profile.slip.cta')}
        variant="secondary"
        onPress={onPress}
        disabled={disabled}
      />
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
