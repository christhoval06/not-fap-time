import React, { useEffect, useState } from 'react';
import { Animated, AppState, StyleSheet, Text, View } from 'react-native';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';

interface PrivacyShieldOverlayProps {
  /** When false the overlay never renders (user turned off app-switcher hiding). */
  enabled?: boolean;
}

const HALO_OUTER = 168;
const HALO_INNER = 104;
const FADE_MS = 120;

/**
 * Neutral cover shown whenever the app is not in the foreground, so the
 * app switcher snapshot never reveals streaks, chats or reflections.
 */
export function PrivacyShieldOverlay({
  enabled = true,
}: PrivacyShieldOverlayProps): React.JSX.Element | null {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(
    () => (AppState.currentState ?? 'active') !== 'active',
  );
  const [opacity] = useState(() => new Animated.Value(visible ? 1 : 0));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        // Fade out on return; appear instantly on leave so the snapshot is covered.
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE_MS,
          useNativeDriver: true,
        }).start(({ finished }) => finished && setVisible(false));
      } else {
        opacity.stopAnimation();
        opacity.setValue(1);
        setVisible(true);
      }
    });
    return () => subscription.remove();
  }, [opacity]);

  if (!enabled || !visible) {
    return null;
  }

  const accent = theme.colors.streak;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { backgroundColor: theme.colors.background, opacity },
      ]}
    >
      <View
        style={[
          styles.haloOuter,
          { backgroundColor: `${accent}0D`, borderColor: `${accent}1F` },
        ]}
      >
        <View
          style={[
            styles.haloInner,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: `${accent}55`,
            },
          ]}
        >
          <ShieldCheck color={accent} size={48} />
        </View>
      </View>
      <Text
        style={[
          theme.typography.h1,
          { color: theme.colors.textPrimary, marginTop: theme.spacing.xl },
        ]}
      >
        {t('app.name')}
      </Text>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: `${accent}1A`,
            borderRadius: theme.radii.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs + 2,
            gap: theme.spacing.xs + 2,
            marginTop: theme.spacing.sm,
          },
        ]}
      >
        <Lock color={accent} size={12} />
        <Text style={[theme.typography.micro, styles.upper, { color: accent }]}>
          {t('privacyShield.protected')}
        </Text>
      </View>
      <Text
        style={[
          theme.typography.caption,
          styles.centered,
          {
            color: theme.colors.textMuted,
            marginTop: theme.spacing.lg,
            paddingHorizontal: theme.spacing.xxl,
          },
        ]}
      >
        {t('privacyShield.hint')}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOuter: {
    width: HALO_OUTER,
    height: HALO_OUTER,
    borderRadius: HALO_OUTER / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloInner: {
    width: HALO_INNER,
    height: HALO_INNER,
    borderRadius: HALO_INNER / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { flexDirection: 'row', alignItems: 'center' },
  upper: { textTransform: 'uppercase', letterSpacing: 1.2 },
  centered: { textAlign: 'center' },
});
