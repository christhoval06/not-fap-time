import { CalendarLog, formatDateKey } from '../entities/CalendarLog';
import type { TimeWindow, TriggerInsights } from '../entities/TriggerInsights';

const WINDOWS: readonly TimeWindow[] = [
  'morning',
  'afternoon',
  'evening',
  'lateNight',
];

function getTimeWindow(hour: number): TimeWindow {
  if (hour < 5 || hour >= 22) return 'lateNight';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export class GetTriggerInsightsUseCase {
  execute(
    logs: Record<string, CalendarLog>,
    year: number,
    monthIndex: number,
    now: Date,
  ): TriggerInsights {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const monthsFromCurrent =
      (year - now.getFullYear()) * 12 + monthIndex - now.getMonth();
    let elapsedDays = 0;
    if (monthsFromCurrent < 0) {
      elapsedDays = daysInMonth;
    } else if (monthsFromCurrent === 0) {
      elapsedDays = now.getDate();
    }

    const firstDateKey = formatDateKey(year, monthIndex, 1);
    const lastDateKey = formatDateKey(year, monthIndex, daysInMonth);
    const elapsedDateKey = formatDateKey(year, monthIndex, elapsedDays);
    const resets = { morning: 0, afternoon: 0, evening: 0, lateNight: 0 };
    let checkedInDays = 0;

    for (const { dateKey, status, statusAt } of Object.values(logs)) {
      if (dateKey < firstDateKey || dateKey > lastDateKey) continue;

      if (status === 'clean' && dateKey <= elapsedDateKey) {
        checkedInDays += 1;
      } else if (status === 'reset' && statusAt) {
        const hour = statusAt.getHours();
        if (!Number.isNaN(hour)) {
          resets[getTimeWindow(hour)] += 1;
        }
      }
    }

    let challengingWindow: TriggerInsights['challengingWindow'] = null;
    for (const window of WINDOWS) {
      const resetCount = resets[window];
      if (
        resetCount > 0 &&
        resetCount >= (challengingWindow?.resetCount ?? 0)
      ) {
        challengingWindow = { window, resetCount };
      }
    }

    if (elapsedDays === 0) {
      return { challengingWindow, consistency: null };
    }

    const rate = Math.round((checkedInDays / elapsedDays) * 100);
    const level = rate >= 80 ? 'strong' : rate >= 50 ? 'building' : 'low';

    return {
      challengingWindow,
      consistency: { checkedInDays, elapsedDays, rate, level },
    };
  }
}
