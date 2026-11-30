import React from 'react';
import { DimensionValue, StyleSheet } from 'react-native';
import { useTheme } from '@core/theme';
import { Skeleton, SkeletonGroup } from '@core/ui';

const BUBBLES: ReadonlyArray<{ mine: boolean; width: DimensionValue; height: number }> = [
  { mine: false, width: '62%', height: 44 },
  { mine: true, width: '48%', height: 36 },
  { mine: false, width: '72%', height: 60 },
  { mine: true, width: '56%', height: 44 },
  { mine: false, width: '40%', height: 36 },
];

interface MessageListSkeletonProps {
  accessibilityLabel: string;
}

/** Alternating bubble placeholders shown while messages are fetched and decrypted. */
export function MessageListSkeleton({
  accessibilityLabel,
}: MessageListSkeletonProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <SkeletonGroup
      accessibilityLabel={accessibilityLabel}
      style={[styles.list, { gap: theme.spacing.sm, padding: theme.spacing.md }]}
    >
      {BUBBLES.map((bubble, index) => (
        <Skeleton
          key={index}
          width={bubble.width}
          height={bubble.height}
          radius="lg"
          style={{ alignSelf: bubble.mine ? 'flex-end' : 'flex-start' }}
        />
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, justifyContent: 'flex-end' },
});
