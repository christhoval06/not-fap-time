export type DayLogStatus = 'clean' | 'reset';

export interface CalendarLog {
  dateKey: string; // YYYY-MM-DD
  status: DayLogStatus;
  note?: string;
  statusAt?: Date;
  updatedAt: Date;
}

export interface CalendarDayCell {
  key: string;
  dayNumber: number | null;
  dateKey: string | null;
}

export function formatDateKey(
  year: number,
  monthIndex: number,
  day: number,
): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
): CalendarDayCell[] {
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const jsDay = new Date(year, monthIndex, 1).getDay();
  const mondayOffset = (jsDay + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < mondayOffset; i += 1) {
    cells.push({ key: `empty-start-${i}`, dayNumber: null, dateKey: null });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = formatDateKey(year, monthIndex, day);
    cells.push({ key: dateKey, dayNumber: day, dateKey });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailing = 7 - remainder;
    for (let i = 0; i < trailing; i += 1) {
      cells.push({ key: `empty-end-${i}`, dayNumber: null, dateKey: null });
    }
  }

  return cells;
}
