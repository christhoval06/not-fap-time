import { ok, Result } from '@core/errors/AppError';
import { TEST_REMINDER_DELAY_MS } from '../entities/ReminderSettings';
import {
  ReminderScheduler,
  TestReminderDelivery,
} from '../repository/ReminderScheduler';
import { ReminderSettingsRepository } from '../repository/ReminderSettingsRepository';

export type TestReminderStatus = TestReminderDelivery | 'permissionDenied';

/** Sends one sample reminder shortly, with the user's sound choice, so they can check it works. */
export class SendTestReminderUseCase {
  constructor(
    private readonly settingsRepository: ReminderSettingsRepository,
    private readonly scheduler: ReminderScheduler,
  ) {}

  async execute(now: Date = new Date()): Promise<Result<TestReminderStatus>> {
    const settings = await this.settingsRepository.getSettings();
    if (!settings.ok) {
      return settings;
    }

    let permission = await this.scheduler.getPermission();
    if (permission !== 'granted') {
      // The user tapped "send test": an explicit moment to ask.
      permission = await this.scheduler.requestPermission();
    }
    if (permission !== 'granted') {
      return ok('permissionDenied');
    }

    return this.scheduler.sendTest(
      new Date(now.getTime() + TEST_REMINDER_DELAY_MS),
      { sound: settings.data.soundEnabled },
    );
  }
}
