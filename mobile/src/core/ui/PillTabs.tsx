import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';

interface PillOption<Value> {
  value: Value;
  label: string;
  badge?: string;
  accessibilityLabel?: string;
}

interface PillTabsProps<Value extends string> {
  options: readonly PillOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  layout?: 'fit' | 'scroll' | 'wrap';
  disabled?: boolean;
}

export function PillTabs<Value extends string>({
  options,
  value,
  onChange,
  layout = 'fit',
  disabled = false,
}: PillTabsProps<Value>): React.JSX.Element {
  const { theme } = useTheme();
  const items = options.map(option => {
    const selected = option.value === value;
    const color = selected
      ? theme.colors.onPrimary
      : theme.colors.textSecondary;
    return (
      <Pressable
        key={option.value}
        accessibilityRole="tab"
        accessibilityLabel={option.accessibilityLabel ?? option.label}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={() => onChange(option.value)}
        style={({ pressed }) => [
          styles.pill,
          layout === 'fit' && styles.fill,
          {
            minHeight: theme.spacing.xxl,
            borderRadius: theme.radii.pill,
            paddingHorizontal:
              layout === 'fit' ? theme.spacing.sm : theme.spacing.md,
            gap: theme.spacing.xs,
            borderColor: selected ? theme.colors.primary : theme.colors.border,
            backgroundColor: selected
              ? theme.colors.primary
              : theme.colors.surface,
            opacity: pressed || disabled ? 0.7 : 1,
          },
        ]}
      >
        <Text style={[theme.typography.caption, styles.label, { color }]}>
          {option.label}
        </Text>
        {option.badge !== undefined ? (
          <Text
            style={[
              theme.typography.micro,
              {
                color: selected ? theme.colors.onPrimary : theme.colors.primary,
                borderRadius: theme.radii.pill,
                borderColor: selected
                  ? theme.colors.onPrimary
                  : theme.colors.border,
                borderWidth: StyleSheet.hairlineWidth,
                paddingHorizontal: theme.spacing.xs,
              },
            ]}
          >
            {option.badge}
          </Text>
        ) : null}
      </Pressable>
    );
  });
  const rowStyle = [
    styles.row,
    { gap: theme.spacing.sm },
    layout === 'wrap' && styles.wrap,
  ];

  return layout === 'scroll' ? (
    <ScrollView
      accessibilityRole="tablist"
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={rowStyle}
    >
      {items}
    </ScrollView>
  ) : (
    <View accessibilityRole="tablist" style={rowStyle}>
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrap: { flexWrap: 'wrap' },
  fill: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: { textAlign: 'center', flexShrink: 1 },
});
