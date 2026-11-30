import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Shield, Wind } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { hapticsService } from '@core/haptics/HapticsService';
import { useTheme } from '@core/theme';
import { AppButton, StatusBadge, SurfaceCard } from '@core/ui';

interface SosBreathingModalProps {
  visible: boolean;
  onClose: () => void;
}

function SosBreathingContent({
  onClose,
}: {
  onClose: () => void;
}): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);
  const [scaleAnim] = useState(() => new Animated.Value(0.8));

  useEffect(() => {
    hapticsService.impact();
    let seconds = 0;
    const timer = setInterval(() => {
      seconds += 1;
      // A soft tap on every inhale / hold / exhale switch (every 4 s) so the
      // rhythm can be followed with eyes closed; a success pulse at 60 s.
      if (seconds === 60) {
        hapticsService.success();
      } else if (seconds < 60 && seconds % 4 === 0) {
        hapticsService.selection();
      }
      setElapsed((prev) => (prev >= 60 ? 60 : prev + 1));
    }, 1000);

    const cycle = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.15,
          duration: 4000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(4000),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 4000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(4000),
      ]),
    );
    cycle.start();

    return () => {
      clearInterval(timer);
      cycle.stop();
    };
  }, [scaleAnim]);

  const phaseIndex = Math.floor((elapsed % 16) / 4);
  const phaseLabel =
    phaseIndex === 0
      ? t('sos.inhale')
      : phaseIndex === 2
        ? t('sos.exhale')
        : t('sos.hold');

  const remaining = Math.max(60 - elapsed, 0);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.topBar}>
        <StatusBadge
          label={t('sos.title')}
          tone="reset"
          outlined
          leading={<Shield color={theme.colors.reset} size={12} />}
        />
        <Text
          style={[
            theme.typography.caption,
            styles.tabular,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t('sos.secondsLeft', { seconds: remaining })}
        </Text>
      </View>

      <View style={styles.centerArea}>
        <Animated.View
          style={[
            styles.breathCircle,
            {
              transform: [{ scale: scaleAnim }],
              backgroundColor: `${theme.colors.streak}1A`,
              borderColor: theme.colors.streak,
            },
          ]}
        >
          <Wind color={theme.colors.streak} size={34} />
        </Animated.View>

        <Text
          style={[
            theme.typography.h1,
            { color: theme.colors.textPrimary, marginTop: theme.spacing.xl },
          ]}
        >
          {phaseLabel}
        </Text>

        <Text
          style={[
            theme.typography.body,
            styles.subtitle,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
          ]}
        >
          {t('sos.subtitle')}
        </Text>
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SurfaceCard style={{ gap: theme.spacing.xs }}>
          <Text
            style={[
              theme.typography.micro,
              styles.uppercase,
              { color: theme.colors.milestone },
            ]}
          >
            {t('sos.reminderTitle')}
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
            {t('sos.reminderBody')}
          </Text>
        </SurfaceCard>

        <AppButton
          label={t('sos.doneCta')}
          onPress={() => {
            hapticsService.tap();
            onClose();
          }}
        />
      </View>
    </SafeAreaView>
  );
}

export function SosBreathingModal({
  visible,
  onClose,
}: SosBreathingModalProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.modalRoot, { backgroundColor: theme.colors.background }]}>
        {visible ? <SosBreathingContent onClose={onClose} /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1 },
  container: { flex: 1, justifyContent: 'space-between', padding: 20 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerArea: { alignItems: 'center', paddingHorizontal: 16 },
  breathCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: { textAlign: 'center' },
  uppercase: { textTransform: 'uppercase', letterSpacing: 0.7 },
  tabular: { fontVariant: ['tabular-nums'] },
});
