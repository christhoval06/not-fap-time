import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lock, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AppHeader,
  SectionHeader,
  SkeletonGroup,
  SkeletonListItem,
  StatusBadge,
  SurfaceCard,
} from '@core/ui';
import { Group } from '@features/groups/domain/entities/Group';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { JoinGroupModal } from '../components/JoinGroupModal';
import { useGroups } from '../hooks/useGroups';

const renderSeparator = () => <View style={styles.separator} />;

export function GroupsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const stackNav =
    useNavigation<NativeStackNavigationProp<GroupsStackParamList>>();
  const tabNav = useNavigation<BottomTabNavigationProp<RootTabParamList>>();

  const {
    groups,
    loading,
    creating,
    joining,
    joinFailed,
    error,
    refresh,
    createGroup,
    joinGroup,
    clearJoinError,
  } = useGroups();

  const [createVisible, setCreateVisible] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [sosVisible, setSosVisible] = useState(false);
  const [joinVisible, setJoinVisible] = useState(false);

  const handleJoin = useCallback(
    (code: string) => {
      void joinGroup(code).then((joined) => {
        if (joined) {
          setJoinVisible(false);
          stackNav.navigate('GroupChat', {
            groupId: joined.groupId,
            groupName: joined.groupName,
          });
        }
      });
    },
    [joinGroup, stackNav],
  );

  const renderItem = useCallback(
    ({ item }: { item: Group }) => (
      <Pressable
        onPress={() =>
          stackNav.navigate('GroupChat', {
            groupId: item.id,
            groupName: item.name,
          })
        }
      >
        <SurfaceCard style={styles.groupCard}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: `${theme.colors.primary}20`,
                borderRadius: theme.radii.sm,
              },
            ]}
          >
            <Users color={theme.colors.primary} size={18} />
          </View>
          <View style={styles.groupInfo}>
            <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
              {item.name}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              {t('groups.memberCount', { count: item.memberIds.length })}
            </Text>
          </View>
          <StatusBadge
            label={t('groups.e2eBadge')}
            tone="streak"
            outlined
            leading={<Lock color={theme.colors.streak} size={11} />}
          />
        </SurfaceCard>
      </Pressable>
    ),
    [stackNav, theme, t],
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingHorizontal: theme.spacing.md,
        },
      ]}
    >
      <AppHeader
        title={t('header.title')}
        trailingAccessibilityLabel={t('tabs.profile')}
        sosLabel={t('header.urgeSos')}
        onPressSos={() => setSosVisible(true)}
        onPressProfile={() => tabNav.navigate('Profile')}
      />

      <View style={styles.titleBar}>
        <SectionHeader title={t('groups.title')} />
        <View style={[styles.titleActions, { gap: theme.spacing.md }]}>
          <Pressable onPress={() => setJoinVisible(true)}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.streak }]}>
              {t('groups.joinCta')}
            </Text>
          </Pressable>
          <Pressable onPress={() => setCreateVisible(true)}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.primary }]}>
              {t('groups.createCta')}
            </Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <SkeletonGroup
          accessibilityLabel={t('groups.loading')}
          style={{ gap: theme.spacing.sm }}
        >
          {Array.from({ length: 4 }, (_, index) => (
            <React.Fragment key={index}>
              <SurfaceCard>
                <SkeletonListItem avatarSize={44} trailing={false} />
              </SurfaceCard>
            </React.Fragment>
          ))}
        </SkeletonGroup>
      ) : error ? (
        <SurfaceCard style={styles.centerCard}>
          <Text style={[theme.typography.body, { color: theme.colors.reset }]}>
            {error}
          </Text>
          <AppButton label={t('groups.retry')} onPress={() => void refresh()} />
        </SurfaceCard>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <SurfaceCard style={styles.centerCard}>
              <Text
                style={[
                  theme.typography.body,
                  styles.centeredText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('groups.empty')}
              </Text>
              <AppButton
                label={t('groups.createCta')}
                onPress={() => setCreateVisible(true)}
              />
            </SurfaceCard>
          }
        />
      )}

      <Modal
        visible={createVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
              {t('groups.createTitle')}
            </Text>
            <TextInput
              value={groupName}
              onChangeText={setGroupName}
              placeholder={t('groups.namePlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              style={[
                theme.typography.body,
                styles.input,
                {
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.md,
                  padding: theme.spacing.sm,
                },
              ]}
            />
            <View style={[styles.modalActions, { gap: theme.spacing.sm }]}>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('streak.cancel')}
                  variant="secondary"
                  onPress={() => setCreateVisible(false)}
                />
              </View>
              <View style={styles.flexOne}>
                <AppButton
                  label={t('groups.createConfirm')}
                  disabled={creating}
                  onPress={() => {
                    void createGroup(groupName).then((ok) => {
                      if (ok) {
                        setGroupName('');
                        setCreateVisible(false);
                      }
                    });
                  }}
                />
              </View>
            </View>
          </SurfaceCard>
        </View>
      </Modal>

      <JoinGroupModal
        visible={joinVisible}
        joining={joining}
        failed={joinFailed}
        onSubmit={handleJoin}
        onClose={() => {
          clearJoinError();
          setJoinVisible(false);
        }}
      />

      <SosBreathingModal
        visible={sosVisible}
        onClose={() => setSosVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  titleActions: { flexDirection: 'row', alignItems: 'center' },
  groupCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupInfo: { flex: 1, gap: 2 },
  centerCard: { alignItems: 'center', gap: 12, padding: 20 },
  centeredText: { textAlign: 'center' },
  separator: { height: 10 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  input: { borderWidth: 1, minHeight: 44 },
  modalActions: { flexDirection: 'row' },
  flexOne: { flex: 1 },
});
