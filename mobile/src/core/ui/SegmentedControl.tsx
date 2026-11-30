import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';

interface Segment<Value extends string> {
  value: Value;
  label: string;
}

interface SegmentedControlProps<Value extends string> {
  segments: readonly Segment<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

export function SegmentedControl<Value extends string>({
  segments,
  value,
  onChange,
}: SegmentedControlProps<Value>): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radii.md,
          gap: theme.spacing.xs,
          padding: theme.spacing.xs,
        },
      ]}
    >
      {segments.map(segment => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(segment.value)}
            style={({ pressed }) => [
              styles.tab,
              {
                backgroundColor: selected
                  ? theme.colors.primary
                  : pressed
                  ? theme.colors.surfaceElevated
                  : theme.colors.surface,
                borderRadius: theme.radii.sm,
                minHeight: theme.spacing.xxl,
                paddingHorizontal: theme.spacing.xs,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.caption,
                styles.label,
                {
                  color: selected
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                },
              ]}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
});
