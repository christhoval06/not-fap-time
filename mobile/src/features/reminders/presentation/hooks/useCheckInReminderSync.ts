import { useEffect } from 'react';
import { AppState } from 'react-native';
import { container } from '@core/di/container';

/**
 * Keeps the queued check-in reminders current: once when the main app opens
 * (asking for notification permission if reminders are on), and every time
 * the app returns to the foreground, so the queue rolls forward and follows
 * time-zone or check-in changes made elsewhere.
 */
export function useCheckInReminderSync(): void {
  useEffect(() => {
    void container.reminders.sync.execute({ promptForPermission: true });
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void container.reminders.sync.execute();
      }
    });
    return () => sub.remove();
  }, []);
}
