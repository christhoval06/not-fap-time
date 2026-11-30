export type LocalizedText = Readonly<Record<string, string>>;

export const DAILY_HABIT_CATEGORIES = [
  'social',
  'screenTime',
  'reading',
  'exercise',
  'focus',
  'other',
] as const;

export type DailyHabitCategory = (typeof DAILY_HABIT_CATEGORIES)[number];

export const DAILY_HABIT_POINTS_CAP = 40;

export interface Challenge {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  type: 'checkins' | 'cleanRun' | 'daily';
  active: boolean;
  pointsPerDay: number;
  category: DailyHabitCategory | null;
  target: number;
  points: number;
  startDay: number;
  endDay: number;
}

export function resolveLocalizedText(
  text: LocalizedText,
  language: string,
): string {
  const locale = language.toLowerCase();
  const lookup = (key: string) =>
    Object.prototype.hasOwnProperty.call(text, key) ? text[key] : undefined;
  return (
    lookup(locale) ||
    lookup(locale.split('-')[0]) ||
    lookup('en') ||
    Object.values(text)[0] ||
    ''
  );
}
