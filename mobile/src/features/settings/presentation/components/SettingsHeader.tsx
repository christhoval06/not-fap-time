import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { IconButton } from '@core/ui';

interface SettingsHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
}

export function SettingsHeader({
  title,
  backLabel,
  onBack,
}: SettingsHeaderProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.row,
        { gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
      ]}
    >
      <IconButton
        onPress={onBack}
        accessibilityLabel={backLabel}
        icon={<ChevronLeft color={theme.colors.textPrimary} size={22} />}
      />
      <Text
        accessibilityRole="header"
        style={[
          theme.typography.h1,
          styles.flex,
          { color: theme.colors.textPrimary },
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
