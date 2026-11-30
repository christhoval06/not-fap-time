import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EyeOff } from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard } from '@core/ui';

interface PinCodeRevealProps {
  pin: string;
  label: string;
  warning: string;
  accessibilityLabel: string;
}

const DIGIT_BOX = 60;

/** Large one-time display of the default PIN, one tile per digit. */
export function PinCodeReveal({
  pin,
  label,
  warning,
  accessibilityLabel,
}: PinCodeRevealProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <SurfaceCard
      style={{
        alignItems: 'center',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.lg,
        borderColor: `${theme.colors.streak}44`,
      }}
    >
      <StatusBadge label={label} tone="streak" />
      <View
        accessible
        accessibilityLabel={accessibilityLabel}
        style={[styles.digits, { gap: theme.spacing.sm + theme.spacing.xs }]}
      >
        {pin.split('').map((digit, index) => (
          <View
            key={`pin-digit-${index}`}
            style={[
              styles.digitBox,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.display,
                { color: theme.colors.textPrimary },
              ]}
            >
              {digit}
            </Text>
          </View>
        ))}
      </View>
      <View style={[styles.warning, { gap: theme.spacing.sm }]}>
        <EyeOff color={theme.colors.milestone} size={16} />
        <Text
          style={[
            theme.typography.caption,
            styles.warningText,
            { color: theme.colors.milestone },
          ]}
        >
          {warning}
        </Text>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  digits: { flexDirection: 'row' },
  digitBox: {
    width: DIGIT_BOX,
    height: DIGIT_BOX + 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warning: { flexDirection: 'row', alignItems: 'center' },
  warningText: { flexShrink: 1 },
});
