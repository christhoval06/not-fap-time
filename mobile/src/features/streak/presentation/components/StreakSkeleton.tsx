import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';
import { Skeleton, SkeletonGroup, SkeletonText, SurfaceCard } from '@core/ui';

interface StreakSkeletonProps {
  accessibilityLabel: string;
}

/** Mirrors the Streak screen layout (quote, hero ring, CTA, cards) while loading. */
export function StreakSkeleton({
  accessibilityLabel,
}: StreakSkeletonProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <SkeletonGroup
      accessibilityLabel={accessibilityLabel}
      style={{ gap: theme.spacing.md }}
    >
      <Skeleton height={56} radius="md" />
      <SurfaceCard style={[styles.hero, { gap: theme.spacing.md }]}>
        <Skeleton circle={180} />
        <Skeleton width="40%" height={14} />
      </SurfaceCard>
      <Skeleton height={52} radius="pill" />
      <SurfaceCard>
        <SkeletonText lines={3} />
      </SurfaceCard>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <Skeleton height={88} radius="lg" style={styles.flexOne} />
        <Skeleton height={88} radius="lg" style={styles.flexOne} />
      </View>
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center' },
  row: { flexDirection: 'row' },
  flexOne: { flex: 1 },
});
