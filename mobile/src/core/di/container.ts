import { featureFlags } from '@configs/features';
import { NativeE2ECryptoService } from '@core/crypto/E2ECryptoService';
import { FirebaseChatRepository } from '@features/chat/data/repository/FirebaseChatRepository';
import { SendEncryptedMessageUseCase } from '@features/chat/domain/usecases/SendEncryptedMessageUseCase';
import { SubscribeMessagesUseCase } from '@features/chat/domain/usecases/SubscribeMessagesUseCase';
import { FirebaseGroupInviteRepository } from '@features/groups/data/repository/FirebaseGroupInviteRepository';
import { FirebaseGroupKeyRepository } from '@features/groups/data/repository/FirebaseGroupKeyRepository';
import { FirebaseGroupRepository } from '@features/groups/data/repository/FirebaseGroupRepository';
import { AcceptGroupInviteUseCase } from '@features/groups/domain/usecases/AcceptGroupInviteUseCase';
import { CreateGroupInviteUseCase } from '@features/groups/domain/usecases/CreateGroupInviteUseCase';
import { CreateGroupUseCase } from '@features/groups/domain/usecases/CreateGroupUseCase';
import { SyncGroupKeysUseCase } from '@features/groups/domain/usecases/SyncGroupKeysUseCase';
import { GetGroupUseCase } from '@features/groups/domain/usecases/GetGroupUseCase';
import { GetMyGroupsUseCase } from '@features/groups/domain/usecases/GetMyGroupsUseCase';

import { AsyncStorageDailyAnchorsRepository } from '@features/anchors/data/repository/AsyncStorageDailyAnchorsRepository';
import { GetTodayAnchorsUseCase } from '@features/anchors/domain/usecases/GetTodayAnchorsUseCase';
import { ToggleAnchorUseCase } from '@features/anchors/domain/usecases/ToggleAnchorUseCase';
import { FirebaseAuthRepository } from '@features/auth/data/repository/FirebaseAuthRepository';
import { FirebaseCalendarRepository } from '@features/calendar/data/repository/FirebaseCalendarRepository';
import { GetMonthLogsUseCase } from '@features/calendar/domain/usecases/GetMonthLogsUseCase';
import { GetTriggerInsightsUseCase } from '@features/calendar/domain/usecases/GetTriggerInsightsUseCase';
import { FirebaseStreakRepository } from '@features/streak/data/repository/FirebaseStreakRepository';
import { CheckInTodayUseCase } from '@features/streak/domain/usecases/CheckInTodayUseCase';
import { GetStreakUseCase } from '@features/streak/domain/usecases/GetStreakUseCase';
import { ResetStreakUseCase } from '@features/streak/domain/usecases/ResetStreakUseCase';
import { SaveReflectionUseCase } from '@features/calendar/domain/usecases/SaveReflectionUseCase';
import { FirebaseChallengesRepository } from '@features/challenges/data/repository/FirebaseChallengesRepository';
import { FirebaseDailyHabitDataSource } from '@features/challenges/data/datasources/FirebaseDailyHabitDataSource';
import { FirebaseDailyHabitRepository } from '@features/challenges/data/repository/FirebaseDailyHabitRepository';
import { FirestoreChallengesDataSource } from '@features/challenges/data/datasources/FirestoreChallengesDataSource';
import { GetChallengesUseCase } from '@features/challenges/domain/usecases/GetChallengesUseCase';
import { GetMyPointsUseCase } from '@features/challenges/domain/usecases/GetMyPointsUseCase';
import { GetTodayHabitPointsUseCase } from '@features/challenges/domain/usecases/GetTodayHabitPointsUseCase';
import { JoinChallengeUseCase } from '@features/challenges/domain/usecases/JoinChallengeUseCase';
import { LeaveChallengeUseCase } from '@features/challenges/domain/usecases/LeaveChallengeUseCase';
import { LogDailyHabitUseCase } from '@features/challenges/domain/usecases/LogDailyHabitUseCase';
import { dateKeyToEpochDay } from '@features/streak/data/models/StreakModel';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import { FirestoreFriendsDataSource } from '@features/friends/data/datasources/FirestoreFriendsDataSource';
import { FirebaseFriendsRepository } from '@features/friends/data/repository/FirebaseFriendsRepository';
import { AcceptFriendRequestUseCase } from '@features/friends/domain/usecases/AcceptFriendRequestUseCase';
import { DeclineOrCancelRequestUseCase } from '@features/friends/domain/usecases/DeclineOrCancelRequestUseCase';
import { GetFriendIdsUseCase } from '@features/friends/domain/usecases/GetFriendIdsUseCase';
import { GetFriendProfilesUseCase } from '@features/friends/domain/usecases/GetFriendProfilesUseCase';
import { GetIncomingRequestsUseCase } from '@features/friends/domain/usecases/GetIncomingRequestsUseCase';
import { GetOutgoingRequestsUseCase } from '@features/friends/domain/usecases/GetOutgoingRequestsUseCase';
import { RemoveFriendUseCase } from '@features/friends/domain/usecases/RemoveFriendUseCase';
import { SendFriendRequestUseCase } from '@features/friends/domain/usecases/SendFriendRequestUseCase';
import { FirestoreLeaderboardDataSource } from '@features/leaderboard/data/datasources/FirestoreLeaderboardDataSource';
import { GetFocusTagUseCase } from '@features/leaderboard/domain/usecases/GetFocusTagUseCase';
import { GetMyStandingUseCase } from '@features/leaderboard/domain/usecases/GetMyStandingUseCase';
import { SetFocusTagUseCase } from '@features/leaderboard/domain/usecases/SetFocusTagUseCase';
import { FirebaseLeaderboardRepository } from '@features/leaderboard/data/repository/FirebaseLeaderboardRepository';
import { GetLeaderboardUseCase } from '@features/leaderboard/domain/usecases/GetLeaderboardUseCase';
import { StreakRepositoryStatsProvider } from '@features/leaderboard/data/repository/StreakRepositoryStatsProvider';
import { SyncMyLeaderboardEntryUseCase } from '@features/leaderboard/domain/usecases/SyncMyLeaderboardEntryUseCase';
import { ProfileHandleProvider } from '@features/leaderboard/data/repository/ProfileHandleProvider';
import { AppleCredentialSource } from '@features/auth/data/datasources/AppleCredentialSource';
import { GoogleCredentialSource } from '@features/auth/data/datasources/GoogleCredentialSource';
import { FirebaseAccountLinkRepository } from '@features/auth/data/repository/FirebaseAccountLinkRepository';
import { GetAccountLinkStatusUseCase } from '@features/auth/domain/usecases/GetAccountLinkStatusUseCase';
import { LinkAccountUseCase } from '@features/auth/domain/usecases/LinkAccountUseCase';
import { FirebaseSessionRepository } from '@features/auth/data/repository/FirebaseSessionRepository';
import { GetAuthSessionUseCase } from '@features/auth/domain/usecases/GetAuthSessionUseCase';
import { SignInWithProviderUseCase } from '@features/auth/domain/usecases/SignInWithProviderUseCase';
import { NativeSecurePinDataSource } from '@features/auth/data/datasources/SecurePinDataSource';
import { SecureAppPinRepository } from '@features/auth/data/repository/SecureAppPinRepository';
import { ChangeAppPinUseCase } from '@features/auth/domain/usecases/ChangeAppPinUseCase';
import { GetAppPinUseCase } from '@features/auth/domain/usecases/GetAppPinUseCase';
import { AccountLinkStatusProvider } from '@features/profile/data/repository/AccountLinkStatusProvider';
import { FirebaseHandleRepository } from '@features/profile/data/repository/FirebaseHandleRepository';
import { ChangeHandleUseCase } from '@features/profile/domain/usecases/ChangeHandleUseCase';
import { CheckHandleAvailabilityUseCase } from '@features/profile/domain/usecases/CheckHandleAvailabilityUseCase';
import { EnsureMyHandleUseCase } from '@features/profile/domain/usecases/EnsureMyHandleUseCase';
import { generateRandomHandle } from '@features/profile/domain/entities/RandomHandle';
import { AsyncStorageAvatarRepository } from '@features/profile/data/repository/AsyncStorageAvatarRepository';
import { FirebaseAvatarRepository } from '@features/profile/data/repository/FirebaseAvatarRepository';
import { FirestoreAvatarDataSource } from '@features/profile/data/datasources/FirestoreAvatarDataSource';
import { NativePhotoPicker } from '@features/profile/data/datasources/NativePhotoPicker';
import { GetAvatarUseCase } from '@features/profile/domain/usecases/GetAvatarUseCase';
import { PickAvatarPhotoUseCase } from '@features/profile/domain/usecases/PickAvatarPhotoUseCase';
import { SaveAvatarUseCase } from '@features/profile/domain/usecases/SaveAvatarUseCase';
import { AsyncStoragePreferencesRepository } from '@features/settings/data/repository/AsyncStoragePreferencesRepository';
import { AsyncStorageLanguagePreferenceRepository } from '@features/settings/data/repository/AsyncStorageLanguagePreferenceRepository';
import { GetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/GetLanguagePreferenceUseCase';
import { GetPreferencesUseCase } from '@features/settings/domain/usecases/GetPreferencesUseCase';
import { SetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/SetLanguagePreferenceUseCase';
import { UpdatePreferenceUseCase } from '@features/settings/domain/usecases/UpdatePreferenceUseCase';
import i18n from '@core/l10n/i18n';
import { isSupportedLanguage } from '@core/l10n/languageResources';
import { AsyncStorageReminderSettingsRepository } from '@features/reminders/data/repository/AsyncStorageReminderSettingsRepository';
import { NativeReminderScheduler } from '@features/reminders/data/repository/NativeReminderScheduler';
import { StreakCheckInStatusProvider } from '@features/reminders/data/repository/StreakCheckInStatusProvider';
import { GetReminderSettingsUseCase } from '@features/reminders/domain/usecases/GetReminderSettingsUseCase';
import { SendTestReminderUseCase } from '@features/reminders/domain/usecases/SendTestReminderUseCase';
import { ReminderTimingUseCase } from '@features/reminders/domain/usecases/ReminderTimingUseCase';
import { SyncCheckInRemindersUseCase } from '@features/reminders/domain/usecases/SyncCheckInRemindersUseCase';
import { UpdateReminderSettingsUseCase } from '@features/reminders/domain/usecases/UpdateReminderSettingsUseCase';
import { buildSquadDependencies } from './squads';
import { buildFeedDependencies } from './feed';

const cryptoService = new NativeE2ECryptoService();
const authRepository = new FirebaseAuthRepository();
const appPinRepository = new SecureAppPinRepository(
  new NativeSecurePinDataSource(),
);
const streakRepository = new FirebaseStreakRepository(authRepository);
const calendarRepository = new FirebaseCalendarRepository(authRepository);
const leaderboardRepository = new FirebaseLeaderboardRepository(
  authRepository,
  new FirestoreLeaderboardDataSource(),
  featureFlags.avatarPhotos,
);
const friendsRepository = new FirebaseFriendsRepository(
  authRepository,
  new FirestoreFriendsDataSource(),
);
const getFriendIds = new GetFriendIdsUseCase(friendsRepository);
const currentMonthKey = () => getTodayDateKey().slice(0, 7);
const challengesRepository = new FirebaseChallengesRepository(
  authRepository,
  new FirestoreChallengesDataSource(),
);
const dailyHabitRepository = new FirebaseDailyHabitRepository(
  authRepository,
  new FirebaseDailyHabitDataSource(),
);
const todayLocalEpochDay = () => dateKeyToEpochDay(getTodayDateKey())!;
const todayUtcEpochDay = () => Math.floor(Date.now() / 86_400_000);
const avatarRepository = new FirebaseAvatarRepository(
  authRepository,
  new FirestoreAvatarDataSource(),
  new AsyncStorageAvatarRepository(),
  featureFlags.avatarPhotos,
);
const credentialSources = {
  apple: new AppleCredentialSource(),
  google: new GoogleCredentialSource(),
};
const sessionRepository = new FirebaseSessionRepository(credentialSources);
const accountLinkRepository = new FirebaseAccountLinkRepository(
  authRepository,
  credentialSources,
);
const handleRepository = new FirebaseHandleRepository(authRepository);
const preferencesRepository = new AsyncStoragePreferencesRepository();
const languagePreferenceRepository =
  new AsyncStorageLanguagePreferenceRepository(isSupportedLanguage);
const dailyAnchorsRepository = new AsyncStorageDailyAnchorsRepository();
const groupRepository = new FirebaseGroupRepository(authRepository);
const groupKeyRepository = new FirebaseGroupKeyRepository();
const groupInviteRepository = new FirebaseGroupInviteRepository(authRepository);
const syncGroupKeys = new SyncGroupKeysUseCase(
  authRepository,
  groupRepository,
  cryptoService,
  groupKeyRepository,
  groupKeyRepository,
);
const reminderSettingsRepository = new AsyncStorageReminderSettingsRepository();
const reminderScheduler = new NativeReminderScheduler(() => ({
  title: i18n.t('reminders.notification.title'),
  body: i18n.t('reminders.notification.body'),
  testTitle: i18n.t('reminders.notification.testTitle'),
  testBody: i18n.t('reminders.notification.testBody'),
  channelName: i18n.t('reminders.notification.channel'),
  silentChannelName: i18n.t('reminders.notification.channelSilent'),
}));
const syncReminders = new SyncCheckInRemindersUseCase(
  reminderSettingsRepository,
  new StreakCheckInStatusProvider(streakRepository),
  reminderScheduler,
);
const chatRepository = new FirebaseChatRepository(
  authRepository,
  cryptoService,
);

export const container = {
  feed: buildFeedDependencies(authRepository, cryptoService),
  streak: {
    getStreak: new GetStreakUseCase(streakRepository),
    checkInToday: new CheckInTodayUseCase(streakRepository),
    resetStreak: new ResetStreakUseCase(streakRepository),
  },
  anchors: {
    getToday: new GetTodayAnchorsUseCase(dailyAnchorsRepository),
    toggle: new ToggleAnchorUseCase(dailyAnchorsRepository),
  },
  calendar: {
    getMonthLogs: new GetMonthLogsUseCase(calendarRepository),
    getTriggerInsights: new GetTriggerInsightsUseCase(),
    saveReflection: new SaveReflectionUseCase(calendarRepository),
  },
  challenges: {
    getChallenges: new GetChallengesUseCase(
      challengesRepository,
      challengesRepository,
      todayLocalEpochDay,
    ),
    join: new JoinChallengeUseCase(challengesRepository, todayUtcEpochDay),
    leave: new LeaveChallengeUseCase(challengesRepository),
    getMyPoints: new GetMyPointsUseCase(challengesRepository),
    logDailyHabit: new LogDailyHabitUseCase(
      dailyHabitRepository,
      todayLocalEpochDay,
    ),
    getTodayHabitPoints: new GetTodayHabitPointsUseCase(
      dailyHabitRepository,
      todayLocalEpochDay,
    ),
  },
  friends: {
    getFriendIds,
    getProfiles: new GetFriendProfilesUseCase(friendsRepository),
    getIncoming: new GetIncomingRequestsUseCase(friendsRepository),
    getOutgoing: new GetOutgoingRequestsUseCase(friendsRepository),
    send: new SendFriendRequestUseCase(friendsRepository, friendsRepository),
    accept: new AcceptFriendRequestUseCase(friendsRepository),
    declineOrCancel: new DeclineOrCancelRequestUseCase(friendsRepository),
    remove: new RemoveFriendUseCase(friendsRepository),
  },
  leaderboard: {
    getTopEntries: new GetLeaderboardUseCase(
      leaderboardRepository,
      getFriendIds,
      currentMonthKey,
    ),
    getMyStanding: new GetMyStandingUseCase(
      leaderboardRepository,
      currentMonthKey,
      todayLocalEpochDay,
    ),
    getFocusTag: new GetFocusTagUseCase(leaderboardRepository),
    setFocusTag: new SetFocusTagUseCase(leaderboardRepository),
    todayLocalEpochDay,
    currentMonthKey,
    syncMyEntry: new SyncMyLeaderboardEntryUseCase(
      new StreakRepositoryStatsProvider(streakRepository),
      new ProfileHandleProvider(handleRepository),
      leaderboardRepository,
    ),
  },
  squads: buildSquadDependencies(
    authRepository,
    new ProfileHandleProvider(handleRepository),
  ),
  groups: {
    getGroup: new GetGroupUseCase(groupRepository),
    getMyGroups: new GetMyGroupsUseCase(groupRepository),
    createGroup: new CreateGroupUseCase(
      groupRepository,
      cryptoService,
      syncGroupKeys,
    ),
    syncKeys: syncGroupKeys,
    createInvite: new CreateGroupInviteUseCase(groupInviteRepository),
    acceptInvite: new AcceptGroupInviteUseCase(
      groupInviteRepository,
      syncGroupKeys,
    ),
  },
  auth: {
    getSession: new GetAuthSessionUseCase(sessionRepository),
    signIn: new SignInWithProviderUseCase(sessionRepository),
    getLinkStatus: new GetAccountLinkStatusUseCase(accountLinkRepository),
    linkAccount: new LinkAccountUseCase(accountLinkRepository),
    getPin: new GetAppPinUseCase(appPinRepository),
    changePin: new ChangeAppPinUseCase(appPinRepository),
  },
  profile: {
    ensureHandle: new EnsureMyHandleUseCase(handleRepository, generateRandomHandle),
    checkHandle: new CheckHandleAvailabilityUseCase(handleRepository),
    changeHandle: new ChangeHandleUseCase(
      handleRepository,
      new AccountLinkStatusProvider(accountLinkRepository),
    ),
    getAvatar: new GetAvatarUseCase(avatarRepository),
    saveAvatar: new SaveAvatarUseCase(avatarRepository),
    pickAvatarPhoto: new PickAvatarPhotoUseCase(new NativePhotoPicker()),
  },
  settings: {
    getPreferences: new GetPreferencesUseCase(preferencesRepository),
    updatePreference: new UpdatePreferenceUseCase(preferencesRepository),
    getLanguagePreference: new GetLanguagePreferenceUseCase(
      languagePreferenceRepository,
    ),
    setLanguagePreference: new SetLanguagePreferenceUseCase(
      languagePreferenceRepository,
    ),
  },
  reminders: {
    getSettings: new GetReminderSettingsUseCase(reminderSettingsRepository),
    updateSettings: new UpdateReminderSettingsUseCase(
      reminderSettingsRepository,
      syncReminders,
    ),
    sync: syncReminders,
    timing: new ReminderTimingUseCase(reminderScheduler),
    sendTest: new SendTestReminderUseCase(
      reminderSettingsRepository,
      reminderScheduler,
    ),
  },
  chat: {
    subscribeMessages: new SubscribeMessagesUseCase(chatRepository),
    sendMessage: new SendEncryptedMessageUseCase(chatRepository),
  },
} as const;
