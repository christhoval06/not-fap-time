import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, ChevronLeft, Flame, Lock, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, IconButton, useReducedMotion } from '@core/ui';
import { OnboardingSlide } from '../components/OnboardingSlide';
import { PageIndicator } from '../components/PageIndicator';
import { useOnboardingPager } from '../hooks/useOnboardingPager';

interface OnboardingScreenProps {
  onComplete: () => void;
}

interface SlideItem {
  id: string;
  eyebrowKey: string;
  titleKey: string;
  descKey: string;
  Icon: typeof Flame;
}

const SLIDES: SlideItem[] = [
  {
    id: 'streak',
    eyebrowKey: 'onboarding.slide1Eyebrow',
    titleKey: 'onboarding.slide1Title',
    descKey: 'onboarding.slide1Desc',
    Icon: Flame,
  },
  {
    id: 'accountability',
    eyebrowKey: 'onboarding.slide2Eyebrow',
    titleKey: 'onboarding.slide2Title',
    descKey: 'onboarding.slide2Desc',
    Icon: Users,
  },
  {
    id: 'privacy',
    eyebrowKey: 'onboarding.slide3Eyebrow',
    titleKey: 'onboarding.slide3Title',
    descKey: 'onboarding.slide3Desc',
    Icon: Lock,
  },
];

export function OnboardingScreen({
  onComplete,
}: OnboardingScreenProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const pager = useOnboardingPager<SlideItem>(SLIDES.length, onComplete);
  const reducedMotion = useReducedMotion();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View
        style={[
          styles.topRow,
          { paddingHorizontal: theme.spacing.md, minHeight: 52 },
        ]}
      >
        {pager.index > 0 ? (
          <IconButton
            bordered={false}
            icon={<ChevronLeft color={theme.colors.textSecondary} size={24} />}
            onPress={pager.back}
            accessibilityLabel={t('onboarding.back')}
          />
        ) : (
          <View />
        )}
        {!pager.isLast ? (
          <Pressable
            onPress={onComplete}
            hitSlop={12}
            accessibilityRole="button"
            style={{ padding: theme.spacing.sm }}
          >
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t('onboarding.skip')}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Animated.FlatList
        ref={pager.listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={pager.onScroll}
        onMomentumScrollEnd={pager.onMomentumScrollEnd}
        scrollEventThrottle={16}
        style={styles.pager}
        extraData={pager.index}
        renderItem={({ item, index }) => (
          <OnboardingSlide
            width={pager.width}
            index={index}
            progress={pager.progress}
            active={index === pager.index}
            reducedMotion={reducedMotion}
            icon={<item.Icon color={theme.colors.streak} size={52} />}
            eyebrow={t(item.eyebrowKey)}
            title={t(item.titleKey)}
            description={t(item.descKey)}
          />
        )}
      />

      <View
        style={{
          gap: theme.spacing.lg,
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
        }}
      >
        <PageIndicator
          count={SLIDES.length}
          progress={pager.progress}
          accessibilityLabel={t('onboarding.pageA11y', {
            current: pager.index + 1,
            total: SLIDES.length,
          })}
        />
        <AppButton
          label={pager.isLast ? t('onboarding.getStarted') : t('onboarding.next')}
          onPress={pager.next}
          trailing={<ArrowRight color={theme.colors.onPrimary} size={18} />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pager: { flex: 1 },
});
