import { useCheckInReminderSync } from '../hooks/useCheckInReminderSync';

/** Renders nothing; mounts the reminder sync alongside the unlocked app. */
export function CheckInReminderSync(): null {
  useCheckInReminderSync();
  return null;
}
