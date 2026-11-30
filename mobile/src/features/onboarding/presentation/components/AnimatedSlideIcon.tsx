import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useTheme } from '@core/theme';

interface AnimatedSlideIconProps {
  icon: React.ReactNode;
  /** This slide's position in the pager. */
  index: number;
  /** Pager scroll position in pages. */
  progress: ReturnType<typeof Animated.divide>;
  active: boolean;
  reducedMotion: boolean;
}

const HALO_OUTER = 184;
const HALO_INNER = 120;
const PULSE_MS = 1600;

/**
 * Three layers, each on its own view because native-driven and JS-driven
 * animations cannot share one:
 *  - scroll: icon scales, tilts and fades as the slide is swiped in/out
 *  - pulse: the outer halo slowly breathes
 *  - pop: the icon springs in each time its slide becomes active
 */
export function AnimatedSlideIcon({
  icon,
  index,
  progress,
  active,
  reducedMotion,
}: AnimatedSlideIconProps): React.JSX.Element {
  const { theme } = useTheme();
  const accent = theme.colors.streak;
  const [pulse] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);

  useEffect(() => {
    if (!active || reducedMotion) {
      return;
    }
    pop.setValue(0.6);
    Animated.spring(pop, {
      toValue: 1,
      friction: 4,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [active, pop, reducedMotion]);

  const inputRange = [index - 1, index, index + 1];
  const scrollStyle = reducedMotion
    ? null
    : {
        opacity: progress.interpolate({
          inputRange,
          outputRange: [0, 1, 0],
          extrapolate: 'clamp',
        }),
        transform: [
          {
            scale: progress.interpolate({
              inputRange,
              outputRange: [0.5, 1, 0.5],
              extrapolate: 'clamp',
            }),
          },
          {
            rotate: progress.interpolate({
              inputRange,
              outputRange: ['-25deg', '0deg', '25deg'],
              extrapolate: 'clamp',
            }),
          },
        ],
      };

  const pulseStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
    transform: [
      { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
    ],
  };

  return (
    <Animated.View style={[styles.frame, scrollStyle]}>
      <Animated.View
        style={[
          styles.haloOuter,
          { backgroundColor: `${accent}0D`, borderColor: `${accent}1F` },
          pulseStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.haloInner,
          {
            backgroundColor: theme.colors.surfaceElevated,
            borderColor: `${accent}55`,
            transform: [{ scale: pop }],
          },
        ]}
      >
        {icon}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: HALO_OUTER,
    height: HALO_OUTER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOuter: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    bottom: 0,
    borderRadius: HALO_OUTER / 2,
    borderWidth: 1,
  },
  haloInner: {
    width: HALO_INNER,
    height: HALO_INNER,
    borderRadius: HALO_INNER / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
