import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Animated,
  DimensionValue,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@core/theme';
import { useReducedMotion } from './useReducedMotion';

const PULSE_MIN = 0.45;
const PULSE_MAX = 1;
const PULSE_HALF_MS = 750;

/** Shared pulse so every bone inside a group breathes in sync. */
const PulseContext = createContext<Animated.Value | null>(null);

function usePulse(): Animated.Value {
  const reducedMotion = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(PULSE_MAX));

  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(PULSE_MAX);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: PULSE_MIN,
          duration: PULSE_HALF_MS,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: PULSE_MAX,
          duration: PULSE_HALF_MS,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);

  return pulse;
}

interface SkeletonGroupProps {
  children: React.ReactNode;
  /** Announced to screen readers while content loads (pass a translated string). */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Wraps a loading layout: drives one shared pulse animation and exposes the
 * whole block to assistive tech as a single busy element.
 */
export function SkeletonGroup({
  children,
  accessibilityLabel,
  style,
}: SkeletonGroupProps): React.JSX.Element {
  const pulse = usePulse();

  return (
    <PulseContext.Provider value={pulse}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: true }}
        style={style}
      >
        {children}
      </View>
    </PulseContext.Provider>
  );
}

type RadiusToken = 'sm' | 'md' | 'lg' | 'pill';

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: RadiusToken;
  /** Render a circle of this diameter (overrides width/height/radius). */
  circle?: number;
  style?: StyleProp<ViewStyle>;
}

function SkeletonBone({
  pulse,
  width = '100%',
  height = 14,
  radius = 'sm',
  circle,
  style,
}: SkeletonProps & { pulse: Animated.Value }): React.JSX.Element {
  const { theme } = useTheme();
  const shape: ViewStyle = circle
    ? { width: circle, height: circle, borderRadius: circle / 2 }
    : { width, height, borderRadius: theme.radii[radius] };

  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        { backgroundColor: theme.colors.surfaceElevated, opacity: pulse },
        shape,
        style,
      ]}
    />
  );
}

function StandaloneBone(props: SkeletonProps): React.JSX.Element {
  const pulse = usePulse();
  return <SkeletonBone {...props} pulse={pulse} />;
}

/** A single animated placeholder block. Use inside `SkeletonGroup` when possible. */
export function Skeleton(props: SkeletonProps): React.JSX.Element {
  const pulse = useContext(PulseContext);
  return pulse ? (
    <SkeletonBone {...props} pulse={pulse} />
  ) : (
    <StandaloneBone {...props} />
  );
}

interface SkeletonTextProps {
  lines?: number;
  /** Width of the final line, to mimic ragged paragraph endings. */
  lastLineWidth?: DimensionValue;
  lineHeight?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonText({
  lines = 2,
  lastLineWidth = '60%',
  lineHeight = 12,
  style,
}: SkeletonTextProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View style={[{ gap: theme.spacing.sm }, style]}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          height={lineHeight}
          width={index === lines - 1 && lines > 1 ? lastLineWidth : '100%'}
        />
      ))}
    </View>
  );
}

interface SkeletonListItemProps {
  /** Diameter of the leading avatar; 0 hides it. */
  avatarSize?: number;
  lines?: number;
  /** Show a short trailing block (e.g. a score or badge). */
  trailing?: boolean;
}

/** Row placeholder shaped like an avatar + text + optional trailing value. */
export function SkeletonListItem({
  avatarSize = 40,
  lines = 2,
  trailing = false,
}: SkeletonListItemProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View style={[styles.row, { gap: theme.spacing.md }]}>
      {avatarSize > 0 ? <Skeleton circle={avatarSize} /> : null}
      <SkeletonText lines={lines} style={styles.flexOne} />
      {trailing ? <Skeleton width={40} height={20} radius="pill" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flexOne: { flex: 1 },
});
