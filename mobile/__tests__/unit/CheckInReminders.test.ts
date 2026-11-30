import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  computeReminderDates,
  DEFAULT_REMINDER_SETTINGS,
  REMINDER_DAYS_AHEAD,
  ReminderSettings,
} from '@features/reminders/domain/entities/ReminderSettings';
import { CheckInStatusProvider } from '@features/reminders/domain/repository/CheckInStatusProvider';
import {
  NotificationPermission,
  ReminderDelivery,
  ReminderScheduler,
  TestReminderDelivery,
} from '@features/reminders/domain/repository/ReminderScheduler';
import { ReminderSettingsRepository } from '@features/reminders/domain/repository/ReminderSettingsRepository';
import { SyncCheckInRemindersUseCase } from '@features/reminders/domain/usecases/SyncCheckInRemindersUseCase';
import { SendTestReminderUseCase } from '@features/reminders/domain/usecases/SendTestReminderUseCase';
import { ReminderTimingUseCase } from '@features/reminders/domain/usecases/ReminderTimingUseCase';
import { UpdateReminderSettingsUseCase } from '@features/reminders/domain/usecases/UpdateReminderSettingsUseCase';
import { reminderSettingsFromJson } from '@features/reminders/data/models/ReminderSettingsModel';

class InMemoryReminderSettingsRepository implements ReminderSettingsRepository {
  constructor(public saved: ReminderSettings = { ...DEFAULT_REMINDER_SETTINGS }) {}
  async getSettings(): Promise<Result<ReminderSettings>> {
    return ok(this.saved);
  }
  async saveSettings(s: ReminderSettings): Promise<Result<ReminderSettings>> {
    this.saved = s;
    return ok(s);
  }
}

class FakeCheckInStatus implements CheckInStatusProvider {
  constructor(public result: Result<string | null> = ok(null)) {}
  async getLastCheckInDate(): Promise<Result<string | null>> {
    return this.result;
  }
}

class FakeScheduler implements ReminderScheduler {
  public queued: Date[] | null = null;
  public delivery: ReminderDelivery | null = null;
  public test: { fireAt: Date; delivery: ReminderDelivery } | null = null;
  public testDelivery: TestReminderDelivery = 'sent';
  public prompted = false;
  constructor(
    public permission: NotificationPermission = 'granted',
    private readonly grantOnPrompt = true,
  ) {}
  async getPermission() {
    return this.permission;
  }
  async requestPermission() {
    this.prompted = true;
    if (this.grantOnPrompt) {
      this.permission = 'granted';
    }
    return this.permission;
  }
  async replaceReminders(
    dates: Date[],
    delivery: ReminderDelivery,
  ): Promise<Result<void>> {
    this.queued = dates;
    this.delivery = delivery;
    return ok(undefined);
  }
  async sendTest(
    fireAt: Date,
    delivery: ReminderDelivery,
  ): Promise<Result<TestReminderDelivery>> {
    this.test = { fireAt, delivery };
    return ok(this.testDelivery);
  }
  public onTime = true;
  public openedOnTimeSettings = false;
  async canFireOnTime() {
    return this.onTime;
  }
  async openOnTimeSettings() {
    this.openedOnTimeSettings = true;
  }
}

// 28 Nov 2026, local time.
const at = (hour: number, minute = 0) => new Date(2026, 10, 28, hour, minute);

describe('computeReminderDates', () => {
  it('defaults to 8 PM, enabled, with sound', () => {
    expect(DEFAULT_REMINDER_SETTINGS).toEqual({
      enabled: true,
      hour: 20,
      minute: 0,
      soundEnabled: true,
    });
  });

  it('includes tonight when not checked in and the time is still ahead', () => {
    const dates = computeReminderDates(DEFAULT_REMINDER_SETTINGS, null, at(9));
    expect(dates).toHaveLength(REMINDER_DAYS_AHEAD);
    expect(dates[0]).toEqual(at(20));
    expect(dates[1]).toEqual(new Date(2026, 10, 29, 20, 0));
  });

  it('skips today once checked in', () => {
    const dates = computeReminderDates(DEFAULT_REMINDER_SETTINGS, '2026-11-28', at(9));
    expect(dates[0]).toEqual(new Date(2026, 10, 29, 20, 0));
    expect(dates).toHaveLength(REMINDER_DAYS_AHEAD - 1);
  });

  it('skips today when the reminder time has passed', () => {
    const dates = computeReminderDates(DEFAULT_REMINDER_SETTINGS, null, at(20, 30));
    expect(dates[0]).toEqual(new Date(2026, 10, 29, 20, 0));
  });

  it('rolls over month boundaries', () => {
    const dates = computeReminderDates(DEFAULT_REMINDER_SETTINGS, null, at(21));
    expect(dates.map(d => d.getDate()).slice(0, 4)).toEqual([29, 30, 1, 2]);
  });

  it('returns nothing when disabled', () => {
    expect(
      computeReminderDates({ ...DEFAULT_REMINDER_SETTINGS, enabled: false }, null, at(9)),
    ).toEqual([]);
  });
});

describe('SyncCheckInRemindersUseCase', () => {
  const build = (
    settings?: ReminderSettings,
    scheduler = new FakeScheduler(),
    status = new FakeCheckInStatus(),
  ) => ({
    scheduler,
    useCase: new SyncCheckInRemindersUseCase(
      new InMemoryReminderSettingsRepository(settings),
      status,
      scheduler,
    ),
  });

  it('queues reminders, skipping a day already checked in', async () => {
    const { scheduler, useCase } = build(
      undefined,
      new FakeScheduler(),
      new FakeCheckInStatus(ok('2026-11-28')),
    );
    const result = await useCase.execute({ now: at(10) });
    expect(result).toEqual(ok('scheduled'));
    expect(scheduler.queued?.[0]).toEqual(new Date(2026, 10, 29, 20, 0));
  });

  it.each([
    ['2026-11-28', null, new Date(2026, 10, 29, 20)],
    [null, '2026-11-28', at(20)],
  ])(
    'uses the supplied check-in date %s without reading again',
    async (saved, stored, first) => {
      const status = new FakeCheckInStatus(ok(stored));
      const read = jest.spyOn(status, 'getLastCheckInDate');
      const { scheduler, useCase } = build(
        undefined,
        new FakeScheduler(),
        status,
      );

      await useCase.execute({ now: at(10), lastCheckInDate: saved });

      expect(scheduler.queued?.[0]).toEqual(first);
      expect(read).not.toHaveBeenCalled();
    },
  );

  it('clears the queue when reminders are off', async () => {
    const { scheduler, useCase } = build({ ...DEFAULT_REMINDER_SETTINGS, enabled: false });
    expect(await useCase.execute({ now: at(10) })).toEqual(ok('disabled'));
    expect(scheduler.queued).toEqual([]);
  });

  it('does not prompt for permission unless asked to', async () => {
    const { scheduler, useCase } = build(undefined, new FakeScheduler('undetermined'));
    expect(await useCase.execute({ now: at(10) })).toEqual(ok('permissionDenied'));
    expect(scheduler.prompted).toBe(false);
    expect(scheduler.queued).toEqual([]);
  });

  it('prompts when asked and schedules once granted', async () => {
    const { scheduler, useCase } = build(undefined, new FakeScheduler('undetermined'));
    const result = await useCase.execute({ promptForPermission: true, now: at(10) });
    expect(scheduler.prompted).toBe(true);
    expect(result).toEqual(ok('scheduled'));
    expect(scheduler.queued?.length).toBe(REMINDER_DAYS_AHEAD);
  });

  it('reports a refused permission', async () => {
    const { useCase } = build(undefined, new FakeScheduler('denied', false));
    expect(await useCase.execute({ promptForPermission: true, now: at(10) })).toEqual(
      ok('permissionDenied'),
    );
  });

  it('still reminds when the streak cannot be read', async () => {
    const { scheduler, useCase } = build(
      undefined,
      new FakeScheduler(),
      new FakeCheckInStatus(err(new AppError('NETWORK_ERROR', 'offline'))),
    );
    expect(await useCase.execute({ now: at(10) })).toEqual(ok('scheduled'));
    expect(scheduler.queued?.[0]).toEqual(at(20));
  });
});

describe('UpdateReminderSettingsUseCase', () => {
  it('saves the new time and re-queues reminders', async () => {
    const repo = new InMemoryReminderSettingsRepository();
    const scheduler = new FakeScheduler();
    const sync = new SyncCheckInRemindersUseCase(repo, new FakeCheckInStatus(), scheduler);
    const result = await new UpdateReminderSettingsUseCase(repo, sync).execute({
      ...DEFAULT_REMINDER_SETTINGS,
      hour: 7,
    });
    expect(result.ok && result.data.status).toBe('scheduled');
    expect(repo.saved.hour).toBe(7);
    expect(scheduler.queued?.every(d => d.getHours() === 7)).toBe(true);
  });

  it('rejects an out-of-range time without saving', async () => {
    const repo = new InMemoryReminderSettingsRepository();
    const sync = new SyncCheckInRemindersUseCase(repo, new FakeCheckInStatus(), new FakeScheduler());
    const result = await new UpdateReminderSettingsUseCase(repo, sync).execute({
      ...DEFAULT_REMINDER_SETTINGS,
      hour: 24,
    });
    expect(!result.ok && result.error.code).toBe('VALIDATION_ERROR');
    expect(repo.saved).toEqual(DEFAULT_REMINDER_SETTINGS);
  });
});

describe('reminderSettingsFromJson', () => {
  it('falls back to defaults for missing or malformed data', () => {
    expect(reminderSettingsFromJson(null)).toEqual(DEFAULT_REMINDER_SETTINGS);
    expect(reminderSettingsFromJson('not json')).toEqual(DEFAULT_REMINDER_SETTINGS);
    expect(reminderSettingsFromJson('{"v":1,"enabled":false,"hour":99,"minute":0}')).toEqual({
      ...DEFAULT_REMINDER_SETTINGS,
      enabled: false,
    });
  });

  it('reads a stored time and defaults sound for data saved before it existed', () => {
    expect(reminderSettingsFromJson('{"v":1,"enabled":true,"hour":6,"minute":30}')).toEqual({
      enabled: true,
      hour: 6,
      minute: 30,
      soundEnabled: true,
    });
    expect(
      reminderSettingsFromJson('{"v":1,"enabled":true,"hour":6,"minute":30,"soundEnabled":false}')
        .soundEnabled,
    ).toBe(false);
  });
});

describe('reminder sound', () => {
  it('passes the sound choice to the scheduler', async () => {
    const scheduler = new FakeScheduler();
    const useCase = new SyncCheckInRemindersUseCase(
      new InMemoryReminderSettingsRepository({ ...DEFAULT_REMINDER_SETTINGS, soundEnabled: false }),
      new FakeCheckInStatus(),
      scheduler,
    );
    await useCase.execute({ now: at(10) });
    expect(scheduler.delivery).toEqual({ sound: false });
  });
});

describe('SendTestReminderUseCase', () => {
  it('reports when system settings suppress the requested test sound', async () => {
    const scheduler = new FakeScheduler();
    scheduler.testDelivery = 'soundDisabled';

    const result = await new SendTestReminderUseCase(
      new InMemoryReminderSettingsRepository(),
      scheduler,
    ).execute(at(10));

    expect(result).toEqual(ok('soundDisabled'));
  });

  it('sends a test a few seconds out with the chosen sound', async () => {
    const scheduler = new FakeScheduler();
    const repo = new InMemoryReminderSettingsRepository({
      ...DEFAULT_REMINDER_SETTINGS,
      soundEnabled: false,
    });
    const result = await new SendTestReminderUseCase(repo, scheduler).execute(at(10));
    expect(result).toEqual(ok('sent'));
    expect(scheduler.test?.fireAt.getTime()).toBe(at(10).getTime() + 3000);
    expect(scheduler.test?.delivery).toEqual({ sound: false });
    // The daily queue is not touched by a test.
    expect(scheduler.queued).toBeNull();
  });

  it('works even when daily reminders are off', async () => {
    const scheduler = new FakeScheduler();
    const repo = new InMemoryReminderSettingsRepository({
      ...DEFAULT_REMINDER_SETTINGS,
      enabled: false,
    });
    expect(await new SendTestReminderUseCase(repo, scheduler).execute(at(10))).toEqual(ok('sent'));
  });

  it('asks for permission, and reports a refusal without sending', async () => {
    const scheduler = new FakeScheduler('undetermined', false);
    const result = await new SendTestReminderUseCase(
      new InMemoryReminderSettingsRepository(),
      scheduler,
    ).execute(at(10));
    expect(scheduler.prompted).toBe(true);
    expect(result).toEqual(ok('permissionDenied'));
    expect(scheduler.test).toBeNull();
  });
});

describe('ReminderTimingUseCase', () => {
  it('reports late-capable delivery and opens the fix', async () => {
    const scheduler = new FakeScheduler();
    scheduler.onTime = false;
    const timing = new ReminderTimingUseCase(scheduler);
    expect(await timing.isOnTime()).toBe(false);
    await timing.openSettings();
    expect(scheduler.openedOnTimeSettings).toBe(true);
  });
});

describe('8:00 AM reminder scheduling', () => {
  it('fires today at 8:00 when set before 8 and not yet checked in', () => {
    const dates = computeReminderDates(
      { ...DEFAULT_REMINDER_SETTINGS, hour: 8 },
      null,
      at(7, 55),
    );
    expect(dates[0]).toEqual(at(8));
  });

  it('starts tomorrow when today is already checked in', () => {
    const dates = computeReminderDates(
      { ...DEFAULT_REMINDER_SETTINGS, hour: 8 },
      '2026-11-28',
      at(7, 55),
    );
    expect(dates[0]).toEqual(new Date(2026, 10, 29, 8, 0));
  });
});
