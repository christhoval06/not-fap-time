import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ProfileStackParamList } from '@core/navigation/ProfileStack';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AppHeader,
  SkeletonGroup,
  SkeletonListItem,
  SkeletonText,
  SurfaceCard,
} from '@core/ui';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { AccountIdentitySection } from '../components/AccountIdentitySection';
import { AvatarPickerModal } from '../components/AvatarPickerModal';
import { MilestonesSection } from '../components/MilestonesSection';
import { ProfileIdentityCard } from '../components/ProfileIdentityCard';
import { QuickHelpCard } from '../components/QuickHelpCard';
import { SlipCard } from '../components/SlipCard';
import { SlipConfirmModal } from '../components/SlipConfirmModal';
import { UsernameModal } from '../components/UsernameModal';
import { useAccountIdentity } from '../hooks/useAccountIdentity';
import { useAvatar } from '../hooks/useAvatar';
import { useProfile } from '../hooks/useProfile';
import { useUsernameEditor } from '../hooks/useUsernameEditor';

type ProfileNavigation = CompositeNavigationProp<
  NativeStackNavigationProp<ProfileStackParamList, 'ProfileHome'>,
  BottomTabNavigationProp<RootTabParamList>
>;

export function ProfileScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<ProfileNavigation>();
  const {
    currentDays,
    bestDays,
    milestones,
    loading,
    submitting,
    error,
    refresh,
    logSlip,
  } = useProfile();
  const avatarState = useAvatar();
  const account = useAccountIdentity();
  const usernameEditor = useUsernameEditor(
    account.handle,
    account.onHandleChanged,
  );

  const [sosVisible, setSosVisible] = useState(false);
  const [slipVisible, setSlipVisible] = useState(false);

  const callCrisisLine = () => {
    void Linking.openURL(`tel:${t('profile.help.crisisPhone')}`);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.xl,
          gap: theme.spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title={t('header.title')}
          sosLabel={t('header.urgeSos')}
          sosAccessibilityHint={t('profile.sosHint')}
          onPressSos={() => setSosVisible(true)}
          onPressProfile={() => navigation.navigate('Settings')}
          trailingIcon={
            <Settings color={theme.colors.textSecondary} size={18} />
          }
          trailingAccessibilityLabel={t('profile.settingsA11y')}
        />

        {loading ? (
          <SkeletonGroup
            accessibilityLabel={t('profile.loading')}
            style={{ gap: theme.spacing.md }}
          >
            <SurfaceCard>
              <SkeletonListItem avatarSize={64} lines={2} />
            </SurfaceCard>
            <SurfaceCard>
              <SkeletonText lines={3} />
            </SurfaceCard>
            <SurfaceCard>
              <SkeletonText lines={2} />
            </SurfaceCard>
          </SkeletonGroup>
        ) : error ? (
          <SurfaceCard style={{ gap: theme.spacing.md }}>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              {error}
            </Text>
            <AppButton
              label={t('profile.retry')}
              onPress={() => void refresh()}
            />
          </SurfaceCard>
        ) : (
          <>
            <ProfileIdentityCard
              handle={account.handle}
              isLinked={account.status?.isLinked ?? false}
              currentDays={currentDays}
              bestDays={bestDays}
              earnedCount={milestones.earned.length}
              totalCount={milestones.total}
              avatar={avatarState.avatar}
              onEditAvatar={avatarState.openEditor}
            />
            <AccountIdentitySection
              account={account}
              onEditUsername={usernameEditor.open}
            />
            <QuickHelpCard
              onBreathe={() => setSosVisible(true)}
              onCallCrisisLine={callCrisisLine}
              onOpenBuddy={() => navigation.navigate('Groups')}
            />
            <MilestonesSection progress={milestones} />
            <SlipCard
              onPress={() => setSlipVisible(true)}
              disabled={submitting}
            />
          </>
        )}
      </ScrollView>

      <SlipConfirmModal
        visible={slipVisible}
        onCancel={() => setSlipVisible(false)}
        onConfirm={() => {
          setSlipVisible(false);
          void logSlip();
        }}
      />
      <AvatarPickerModal {...avatarState} />
      <UsernameModal editor={usernameEditor} />
      <SosBreathingModal
        visible={sosVisible}
        onClose={() => setSosVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
