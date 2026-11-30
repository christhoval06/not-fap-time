import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';
import { StatusBadge } from '@core/ui';
import { AnimatedSlideIcon } from './AnimatedSlideIcon';
import { TypewriterText } from './TypewriterText';

interface OnboardingSlideProps {
  width: number;
  index: number;
  progress: ReturnType<typeof Animated.divide>;
  active: boolean;
  reducedMotion: boolean;
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
}

export function OnboardingSlide({
  width,
  index,
  progress,
  active,
  reducedMotion,
  icon,
  eyebrow,
  title,
  description,
}: OnboardingSlideProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      style={[styles.slide, { width, paddingHorizontal: theme.spacing.xl }]}
    >
      <AnimatedSlideIcon
        icon={icon}
        index={index}
        progress={progress}
        active={active}
        reducedMotion={reducedMotion}
      />

      <View style={{ marginTop: theme.spacing.xl }}>
        <StatusBadge label={eyebrow} tone="streak" />
      </View>
      <Text
        accessibilityRole="header"
        style={[
          theme.typography.h1,
          styles.centered,
          { color: theme.colors.textPrimary, marginTop: theme.spacing.md },
        ]}
      >
        {title}
      </Text>
      <View style={[styles.descBlock, { marginTop: theme.spacing.sm }]}>
        <TypewriterText
          // Remount on each activation so typing restarts from the first letter.
          key={active ? 'typing' : 'idle'}
          text={description}
          active={active}
          reducedMotion={reducedMotion}
          style={[
            theme.typography.body,
            styles.centered,
            { color: theme.colors.textSecondary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { alignItems: 'center', justifyContent: 'center' },
  descBlock: { alignSelf: 'stretch' },
  centered: { textAlign: 'center' },
});
