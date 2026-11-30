export interface Streak {
  currentDays: number;
  bestDays: number;
  lastCheckInDate: string | null; // YYYY-MM-DD (local date)
  updatedAt: Date;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
