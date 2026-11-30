/** Locale-aware clock time, e.g. "8:00 PM" or "20:00". */
export function formatReminderTime(
  hour: number,
  minute: number,
  locale: string,
): string {
  const date = new Date(2000, 0, 1, hour, minute);
  try {
    return date.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
}
