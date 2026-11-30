import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import {
  DEFAULT_REMINDER_SETTINGS,
  ReminderSettings,
} from '@features/reminders/domain/entities/ReminderSettings';
import { ReminderSyncStatus } from '@features/reminders/domain/usecases/SyncCheckInRemindersUseCase';
import { TestReminderStatus } from '@features/reminders/domain/usecases/SendTestReminderUseCase';

export type TestNotificationState = TestReminderStatus | 'sending' | 'error' | null;

export function useReminderSettings() {
  const [settings, setSettings] = useState<ReminderSettings>(
    DEFAULT_REMINDER_SETTINGS,
  );
  const [status, setStatus] = useState<ReminderSyncStatus | null>(null);
  const [error, setError] = useState(false);
  const [testState, setTestState] = useState<TestNotificationState>(null);
  const [onTime, setOnTime] = useState(true);
  const latest = useRef(settings);

  useEffect(() => {
    latest.current = settings;
  }, [settings]);

  useEffect(() => {
    let active = true;
    const refreshStatus = () =>
      Promise.all([
        container.reminders.sync.execute(),
        container.reminders.timing.isOnTime(),
      ]).then(([result, exact]) => {
        if (!active) {
          return;
        }
        if (result.ok) {
          setStatus(result.data);
        }
        setOnTime(exact);
      });
    void container.reminders.getSettings.execute().then(result => {
      if (active && result.ok) {
        setSettings(result.data);
      }
    });
    void refreshStatus();
    // Pick up permissions granted in system settings while the app was away.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void refreshStatus();
      }
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const save = useCallback(async (next: ReminderSettings) => {
    const previous = latest.current;
    latest.current = next;
    setSettings(next);
    const result = await container.reminders.updateSettings.execute(next);
    if (result.ok) {
      setSettings(result.data.settings);
      setStatus(result.data.status);
      setError(false);
    } else {
      latest.current = previous;
      setSettings(previous);
      setError(true);
    }
  }, []);

  const setEnabled = useCallback(
    (enabled: boolean) => {
      hapticsService.selection();
      void save({ ...latest.current, enabled });
    },
    [save],
  );

  const setTime = useCallback(
    (hour: number, minute: number) => {
      hapticsService.selection();
      void save({ ...latest.current, hour, minute });
    },
    [save],
  );

  const setSoundEnabled = useCallback(
    (soundEnabled: boolean) => {
      hapticsService.selection();
      void save({ ...latest.current, soundEnabled });
    },
    [save],
  );

  const sendTest = useCallback(async () => {
    hapticsService.tap();
    setTestState('sending');
    const result = await container.reminders.sendTest.execute();
    setTestState(result.ok ? result.data : 'error');
  }, []);

  const openSystemSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const openOnTimeSettings = useCallback(() => {
    void container.reminders.timing.openSettings();
  }, []);

  return {
    settings,
    permissionDenied: settings.enabled && status === 'permissionDenied',
    mayArriveLate: settings.enabled && status === 'scheduled' && !onTime,
    openOnTimeSettings,
    error,
    setEnabled,
    setTime,
    setSoundEnabled,
    testState,
    sendTest,
    openSystemSettings,
  };
}
