import type {
  CalendarLog,
  DayLogStatus,
} from '@features/calendar/domain/entities/CalendarLog';
import { GetTriggerInsightsUseCase } from '@features/calendar/domain/usecases/GetTriggerInsightsUseCase';

const now = new Date(2026, 10, 10, 12);
const useCase = new GetTriggerInsightsUseCase();

function log(
  dateKey: string,
  status: DayLogStatus,
  statusAt?: Date,
): CalendarLog {
  return { dateKey, status, statusAt, updatedAt: now };
}

function getInsights(...logs: CalendarLog[]) {
  return useCase.execute(
    Object.fromEntries(logs.map(entry => [entry.dateKey, entry])),
    2026,
    10,
    now,
  );
}

describe('GetTriggerInsightsUseCase', () => {
  it.each([
    [5, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [16, 'afternoon'],
    [17, 'evening'],
    [21, 'evening'],
    [22, 'lateNight'],
    [4, 'lateNight'],
  ])('buckets local hour %i as %s', (hour, window) => {
    const result = getInsights(
      log('2026-11-01', 'reset', new Date(2026, 10, 1, hour)),
    );

    expect(result.challengingWindow).toEqual({ window, resetCount: 1 });
  });

  it('counts resets on both sides of midnight in the same window', () => {
    const result = getInsights(
      log('2026-11-01', 'reset', new Date(2026, 10, 1, 23)),
      log('2026-11-02', 'reset', new Date(2026, 10, 2, 2)),
      log('2026-11-03', 'reset', new Date(2026, 10, 3, 18)),
    );

    expect(result.challengingWindow).toEqual({
      window: 'lateNight',
      resetCount: 2,
    });
  });

  it('prefers the later window in a tie', () => {
    const result = getInsights(
      log('2026-11-01', 'reset', new Date(2026, 10, 1, 18)),
      log('2026-11-02', 'reset', new Date(2026, 10, 2, 9)),
    );

    expect(result.challengingWindow).toEqual({
      window: 'evening',
      resetCount: 1,
    });
  });

  it('ignores resets without a status timestamp and timed clean logs', () => {
    const result = getInsights(
      log('2026-11-01', 'reset'),
      log('2026-11-02', 'clean', new Date(2026, 10, 2, 23)),
    );

    expect(result.challengingWindow).toBeNull();
  });

  it('counts only clean days through today in the displayed month', () => {
    const result = getInsights(
      log('2026-10-31', 'clean'),
      log('2026-11-01', 'reset'),
      log('2026-11-10', 'clean'),
      log('2026-11-11', 'clean'),
    );

    expect(result.consistency).toEqual({
      checkedInDays: 1,
      elapsedDays: 10,
      rate: 10,
      level: 'low',
    });
  });

  it('uses all days in a past month, including leap day', () => {
    const result = useCase.execute(
      { '2024-02-29': log('2024-02-29', 'clean') },
      2024,
      1,
      now,
    );

    expect(result.consistency).toEqual({
      checkedInDays: 1,
      elapsedDays: 29,
      rate: 3,
      level: 'low',
    });
  });

  it('returns no consistency for a future month', () => {
    expect(useCase.execute({}, 2026, 11, now).consistency).toBeNull();
  });

  it.each([
    [8, 80, 'strong'],
    [7, 70, 'building'],
    [5, 50, 'building'],
    [4, 40, 'low'],
    [0, 0, 'low'],
  ])('sets the level for %i clean days out of 10', (days, rate, level) => {
    const logs = Array.from({ length: days }, (_, index) =>
      log(`2026-11-0${index + 1}`, 'clean'),
    );

    expect(getInsights(...logs).consistency).toEqual({
      checkedInDays: days,
      elapsedDays: 10,
      rate,
      level,
    });
  });
});
