import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';
import { SurfaceCard } from './SurfaceCard';

interface MetricTileProps {
  label: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  accentColor?: string;
  progress?: number; // 0..1 optional bar
  /** Smaller value text on an elevated surface, for tiles nested in a card. */
  compact?: boolean;
  accessibilityLabel?: string;
}

export function MetricTile({
  label,
  value,
  subtitle,
  icon,
  accentColor,
  progress,
  compact = false,
  accessibilityLabel,
}: MetricTileProps): React.JSX.Element {
  const { theme } = useTheme();
  const color = accentColor ?? theme.colors.streak;

  return (
    <SurfaceCard
      elevated={compact}
      style={compact ? styles.compactTile : styles.tile}
    >
      <View
        accessible={Boolean(accessibilityLabel)}
        accessibilityLabel={accessibilityLabel}
        style={styles.content}
      >
        <View style={[styles.topRow, { gap: theme.spacing.xs }]}>
          <Text
            numberOfLines={compact ? 1 : undefined}
            style={[
              compact ? theme.typography.micro : theme.typography.caption,
              compact ? styles.uppercase : null,
              { color: theme.colors.textSecondary, flex: 1 },
            ]}
          >
            {label}
          </Text>
          {icon}
        </View>

        <Text
          style={[
            compact ? theme.typography.h2 : theme.typography.h1,
            styles.tabular,
            {
              color: theme.colors.textPrimary,
              marginTop: compact ? theme.spacing.xs : theme.spacing.sm,
            },
          ]}
        >
          {value}
        </Text>

        {subtitle ? (
          <Text
            numberOfLines={compact ? 1 : undefined}
            style={[
              theme.typography.caption,
              { color, marginTop: theme.spacing.xs },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}

        {typeof progress === 'number' ? (
          <View style={{ marginTop: 'auto', paddingTop: theme.spacing.sm }}>
            <View
              style={[
                styles.track,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderRadius: theme.radii.pill,
                },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.min(Math.max(progress, 0), 1) * 100}%`,
                    backgroundColor: color,
                    borderRadius: theme.radii.pill,
                  },
                ]}
              />
            </View>
          </View>
        ) : null}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1 },
  // A definite basis (not flex: 1's basis of 0) so Yoga measures text at a real
  // width inside wrapping rows; otherwise Android lays tiles out far too tall
  // and the parent miscomputes its height, overlapping the next sibling.
  compactTile: { flexGrow: 1, flexShrink: 1, flexBasis: 80 },
  content: { flexGrow: 1 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start' },
  uppercase: { textTransform: 'uppercase', letterSpacing: 0.6 },
  tabular: { fontVariant: ['tabular-nums'] },
  track: { height: 4, overflow: 'hidden' },
  fill: { height: '100%' },
});
