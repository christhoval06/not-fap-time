import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { buildMilestoneProgress } from '@features/profile/domain/entities/Milestone';
import { useStreakRingProgress } from '../hooks/useStreakRingProgress';

interface StreakRingProps {
  days: number;
}

const SIZE = 200;
const STROKE_WIDTH = 14;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function StreakRing({ days }: StreakRingProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const progress = useStreakRingProgress(
    buildMilestoneProgress(days, days).progressToNext,
  );
  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });
  // Hide the rounded cap when there is no progress to display.
  const strokeOpacity = progress.interpolate({
    inputRange: [0, 0.01],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const title = t('streak.title');
  const daysLabel = t('streak.days', { count: days });
  const hours = t('streak.hoursUnbroken', { hours: days * 24 });
  const streakColor = { color: theme.colors.streak };

  return (
    <View
      accessible
      accessibilityLabel={`${title}, ${daysLabel}, ${hours}`}
      style={styles.wrapper}
    >
      <Svg width={SIZE} height={SIZE} accessible={false}>
        <Defs>
          <LinearGradient id="streakArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.streak} />
            <Stop
              offset="100%"
              stopColor={theme.colors.streak}
              stopOpacity={theme.isDark ? 0.65 : 0.95}
            />
          </LinearGradient>
        </Defs>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={theme.colors.surfaceElevated}
          strokeWidth={STROKE_WIDTH}
          fill="none"
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="url(#streakArc)"
          strokeWidth={STROKE_WIDTH}
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          strokeOpacity={strokeOpacity}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />
      </Svg>

      <View style={[styles.centerLabel, { gap: theme.spacing.xs }]}>
        <Text
          style={[
            theme.typography.micro,
            styles.uppercase,
            { color: theme.colors.textSecondary },
          ]}
        >
          {title}
        </Text>
        <View style={[styles.dayRow, { gap: theme.spacing.xs }]}>
          <Text style={[theme.typography.display, streakColor]}>{days}</Text>
          <Text style={[theme.typography.h2, streakColor]}>
            {t('streak.dayUnit')}
          </Text>
        </View>
        <Text
          style={[
            theme.typography.caption,
            styles.tabular,
            { color: theme.colors.textSecondary },
          ]}
        >
          {hours}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  centerLabel: { position: 'absolute', alignItems: 'center' },
  uppercase: { textTransform: 'uppercase' },
  dayRow: { flexDirection: 'row', alignItems: 'baseline' },
  tabular: { fontVariant: ['tabular-nums'] },
});
