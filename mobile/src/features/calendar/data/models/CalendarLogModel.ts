import {
  CalendarLog,
  DayLogStatus,
} from '@features/calendar/domain/entities/CalendarLog';

function isValidStatus(value: unknown): value is DayLogStatus {
  return value === 'clean' || value === 'reset';
}

export const CalendarLogModel = {
  fromRaw(
    docId: string,
    raw: Record<string, unknown> | undefined,
  ): CalendarLog | null {
    if (!raw) {
      return null;
    }

    const status: DayLogStatus = isValidStatus(raw.status)
      ? raw.status
      : 'clean';
    const dateKey = typeof raw.dateKey === 'string' ? raw.dateKey : docId;
    const note = typeof raw.note === 'string' ? raw.note : undefined;
    const statusAt =
      typeof raw.statusAtMs === 'number' ? new Date(raw.statusAtMs) : undefined;
    const updatedAt =
      typeof raw.updatedAtMs === 'number'
        ? new Date(raw.updatedAtMs)
        : new Date();

    return {
      dateKey,
      status,
      note,
      statusAt,
      updatedAt,
    };
  },
};
