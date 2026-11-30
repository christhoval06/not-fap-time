import { ReminderScheduler } from '../repository/ReminderScheduler';

/** Whether reminders land on time, and a way to fix it when they might not. */
export class ReminderTimingUseCase {
  constructor(private readonly scheduler: ReminderScheduler) {}

  isOnTime(): Promise<boolean> {
    return this.scheduler.canFireOnTime();
  }

  openSettings(): Promise<void> {
    return this.scheduler.openOnTimeSettings();
  }
}
