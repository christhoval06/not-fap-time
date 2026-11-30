import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';
import { Skeleton, SkeletonGroup } from '@core/ui';

const WEEKS = 5;
const DAYS_PER_WEEK = 7;

interface MonthGridSkeletonProps {
  accessibilityLabel: string;
}

/** Placeholder 7-column month grid shown while calendar logs load. */
export function MonthGridSkeleton({
  accessibilityLabel,
}: MonthGridSkeletonProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <SkeletonGroup
      accessibilityLabel={accessibilityLabel}
      style={{ gap: theme.spacing.sm }}
    >
      {Array.from({ length: WEEKS }, (_, week) => (
        <View key={week} style={[styles.week, { gap: theme.spacing.xs }]}>
          {Array.from({ length: DAYS_PER_WEEK }, (__, day) => (
            <View key={day} style={styles.day}>
              <Skeleton width="100%" height="100%" radius="sm" />
            </View>
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  day: { flex: 1, aspectRatio: 1 },
});
