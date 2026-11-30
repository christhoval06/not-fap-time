import { useCallback, useEffect, useMemo, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { CalendarLog } from '@features/calendar/domain/entities/CalendarLog';
import type { TriggerInsights } from '@features/calendar/domain/entities/TriggerInsights';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';

interface YearMonth {
  year: number;
  monthIndex: number;
}

interface UseCalendarState {
  year: number;
  monthIndex: number;
  selectedDateKey: string;
  logs: Record<string, CalendarLog>;
  insights: TriggerInsights;
  loading: boolean;
  savingNote: boolean;
  error: string | null;
  selectDate: (dateKey: string) => void;
  goToPrevMonth: () => void;
  goToNextMonth: () => void;
  refresh: () => Promise<void>;
  silentRefresh: () => Promise<void>;
  saveReflection: (note: string) => Promise<void>;
}

export function useCalendar(): UseCalendarState {
  const [{ year, monthIndex }, setYearMonth] = useState<YearMonth>(() => {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    getTodayDateKey(),
  );
  const [logs, setLogs] = useState<Record<string, CalendarLog>>({});
  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => new Date());
  const insights = useMemo(
    () =>
      container.calendar.getTriggerInsights.execute(
        logs,
        year,
        monthIndex,
        today,
      ),
    [logs, year, monthIndex, today],
  );

  useEffect(() => {
    let cancelled = false;

    const loadMonth = async () => {
      const result = await container.calendar.getMonthLogs.execute(
        year,
        monthIndex,
      );
      if (cancelled) {
        return;
      }
      setToday(new Date());
      if (result.ok) {
        setLogs(result.data);
        setError(null);
      } else {
        setError(result.error.message);
      }
      setLoading(false);
    };

    void loadMonth();

    return () => {
      cancelled = true;
    };
  }, [year, monthIndex]);

  const goToPrevMonth = useCallback(() => {
    setLoading(true);
    setError(null);
    setYearMonth((prev) =>
      prev.monthIndex === 0
        ? { year: prev.year - 1, monthIndex: 11 }
        : { year: prev.year, monthIndex: prev.monthIndex - 1 },
    );
  }, []);

  const goToNextMonth = useCallback(() => {
    setLoading(true);
    setError(null);
    setYearMonth((prev) =>
      prev.monthIndex === 11
        ? { year: prev.year + 1, monthIndex: 0 }
        : { year: prev.year, monthIndex: prev.monthIndex + 1 },
    );
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await container.calendar.getMonthLogs.execute(
      year,
      monthIndex,
    );
    setToday(new Date());
    if (result.ok) {
      setLogs(result.data);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, [year, monthIndex]);

  const silentRefresh = useCallback(async () => {
    const result = await container.calendar.getMonthLogs.execute(
      year,
      monthIndex,
    );
    setToday(new Date());
    if (result.ok) {
      setLogs(result.data);
      setError(null);
    }
  }, [year, monthIndex]);

  const saveReflection = useCallback(
    async (note: string) => {
      setSavingNote(true);
      const result = await container.calendar.saveReflection.execute(
        selectedDateKey,
        note,
      );
      if (result.ok) {
        hapticsService.success();
        setLogs((prev) => {
          const existing = prev[selectedDateKey];
          return {
            ...prev,
            [selectedDateKey]: {
              ...result.data,
              status: existing?.status ?? result.data.status,
              statusAt: existing?.statusAt,
            },
          };
        });
      } else {
        hapticsService.error();
      }
      setSavingNote(false);
    },
    [selectedDateKey],
  );

  return {
    year,
    monthIndex,
    selectedDateKey,
    logs,
    insights,
    loading,
    savingNote,
    error,
    selectDate: setSelectedDateKey,
    goToPrevMonth,
    goToNextMonth,
    refresh,
    silentRefresh,
    saveReflection,
  };
}
