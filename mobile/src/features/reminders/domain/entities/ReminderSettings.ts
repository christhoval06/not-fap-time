/** When (and whether) to remind the user to log today's check-in. Local device time. */
export interface ReminderSettings {
  enabled: boolean;
  /** 0-23, local time. */
  hour: number;
  /** 0-59, local time. */
  minute: number;
  /** Play the reminder chime. Off delivers it silently. */
  soundEnabled: boolean;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  hour: 20,
  minute: 0,
  soundEnabled: true,
};

/** Delay before a test notification fires, long enough to lock the phone and see it. */
export const TEST_REMINDER_DELAY_MS = 3000;

/** How many daily reminders are queued ahead. Re-synced on every app open, so this is just a buffer. */
export const REMINDER_DAYS_AHEAD = 14;

export function isValidReminderTime(hour: number, minute: number): boolean {
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  );
}

/** YYYY-MM-DD for the local calendar day, matching the streak's check-in date format. */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * The upcoming moments a reminder should fire: the chosen time on each of the
 * next `days` days, skipping times already past and the day already checked in.
 */
export function computeReminderDates(
  settings: ReminderSettings,
  lastCheckInDate: string | null,
  now: Date,
  days: number = REMINDER_DAYS_AHEAD,
): Date[] {
  if (!settings.enabled) {
    return [];
  }
  const dates: Date[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const fireAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      settings.hour,
      settings.minute,
      0,
      0,
    );
    if (fireAt.getTime() <= now.getTime()) {
      continue;
    }
    if (toLocalDateKey(fireAt) === lastCheckInDate) {
      continue;
    }
    dates.push(fireAt);
  }
  return dates;
}
