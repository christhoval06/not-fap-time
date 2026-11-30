import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Delete, Fingerprint, ScanFace } from 'lucide-react-native';
import { useTheme } from '@core/theme';

interface PinKeypadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  /** When provided, the bottom-left key triggers biometric unlock. */
  onBiometric?: () => void;
  deleteLabel: string;
  biometricLabel: string;
  canDelete: boolean;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];
const KEY_SIZE = 76;

export function PinKeypad({
  onDigit,
  onDelete,
  onBiometric,
  deleteLabel,
  biometricLabel,
  canDelete,
}: PinKeypadProps): React.JSX.Element {
  const { theme } = useTheme();
  const BiometricIcon = Platform.OS === 'ios' ? ScanFace : Fingerprint;

  const renderDigit = (digit: string) => (
    <Pressable
      key={digit}
      onPress={() => onDigit(digit)}
      accessibilityRole="button"
      accessibilityLabel={digit}
      style={({ pressed }) => [
        styles.key,
        {
          backgroundColor: pressed
            ? theme.colors.border
            : theme.colors.surfaceElevated,
        },
      ]}
    >
      <Text
        style={[
          theme.typography.h1,
          styles.digit,
          { color: theme.colors.textPrimary },
        ]}
      >
        {digit}
      </Text>
    </Pressable>
  );

  const renderIconKey = (
    key: string,
    icon: React.ReactNode,
    label: string,
    onPress?: () => void,
  ) =>
    onPress ? (
      <Pressable
        key={key}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.key, { opacity: pressed ? 0.5 : 1 }]}
      >
        {icon}
      </Pressable>
    ) : (
      <View key={key} style={styles.key} />
    );

  return (
    <View style={[styles.pad, { gap: theme.spacing.md }]}>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map(renderDigit)}
        </View>
      ))}
      <View style={styles.row}>
        {renderIconKey(
          'bio',
          <BiometricIcon color={theme.colors.streak} size={30} />,
          biometricLabel,
          onBiometric,
        )}
        {renderDigit('0')}
        {renderIconKey(
          'del',
          <Delete color={theme.colors.textSecondary} size={26} />,
          deleteLabel,
          canDelete ? onDelete : undefined,
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { alignSelf: 'center', width: KEY_SIZE * 3 + 64 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { fontWeight: '500', fontVariant: ['tabular-nums'] },
});
