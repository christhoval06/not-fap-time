import { CalendarLogModel } from '@features/calendar/data/models/CalendarLogModel';

describe('CalendarLogModel', () => {
  const dateKey = '2026-11-01';
  const statusAtMs = Date.UTC(2026, 10, 1, 10);
  const updatedAtMs = Date.UTC(2026, 10, 1, 18);

  it('maps the status and update timestamps independently', () => {
    const result = CalendarLogModel.fromRaw(dateKey, {
      status: 'reset',
      statusAtMs,
      updatedAtMs,
    });

    expect(result?.statusAt).toEqual(new Date(statusAtMs));
    expect(result?.updatedAt).toEqual(new Date(updatedAtMs));
  });

  it('leaves the status timestamp undefined for legacy logs', () => {
    const result = CalendarLogModel.fromRaw(dateKey, {
      status: 'reset',
      updatedAtMs,
    });

    expect(result).not.toBeNull();
    expect(result?.statusAt).toBeUndefined();
  });
});
