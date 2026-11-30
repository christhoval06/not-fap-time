import {
  DEFAULT_REMINDER_SETTINGS,
  isValidReminderTime,
  ReminderSettings,
} from '@features/reminders/domain/entities/ReminderSettings';

/** Stored JSON shape. Versioned so the format can change without losing settings. */
export interface ReminderSettingsModel {
  v: 1;
  enabled: boolean;
  hour: number;
  minute: number;
  /** Added after v1 shipped; missing means the default. */
  soundEnabled?: boolean;
}

export function reminderSettingsToModel(
  settings: ReminderSettings,
): ReminderSettingsModel {
  return {
    v: 1,
    enabled: settings.enabled,
    hour: settings.hour,
    minute: settings.minute,
    soundEnabled: settings.soundEnabled,
  };
}

/** Parses stored JSON, falling back to defaults for anything missing or malformed. */
export function reminderSettingsFromJson(
  raw: string | null,
): ReminderSettings {
  if (!raw) {
    return { ...DEFAULT_REMINDER_SETTINGS };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ReminderSettingsModel>;
    const enabled =
      typeof parsed.enabled === 'boolean'
        ? parsed.enabled
        : DEFAULT_REMINDER_SETTINGS.enabled;
    const soundEnabled =
      typeof parsed.soundEnabled === 'boolean'
        ? parsed.soundEnabled
        : DEFAULT_REMINDER_SETTINGS.soundEnabled;
    const hour = parsed.hour;
    const minute = parsed.minute;
    if (
      typeof hour === 'number' &&
      typeof minute === 'number' &&
      isValidReminderTime(hour, minute)
    ) {
      return { enabled, hour, minute, soundEnabled };
    }
    return { ...DEFAULT_REMINDER_SETTINGS, enabled, soundEnabled };
  } catch {
    return { ...DEFAULT_REMINDER_SETTINGS };
  }
}
