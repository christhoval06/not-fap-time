import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';
import {
  buildMonthGrid,
  CalendarLog,
} from '@features/calendar/domain/entities/CalendarLog';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';

interface MonthGridProps {
  year: number;
  monthIndex: number;
  logs: Record<string, CalendarLog>;
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MonthGrid({
  year,
  monthIndex,
  logs,
  selectedDateKey,
  onSelectDate,
}: MonthGridProps): React.JSX.Element {
  const { theme } = useTheme();
  const cells = useMemo(
    () => buildMonthGrid(year, monthIndex),
    [year, monthIndex],
  );
  const todayKey = getTodayDateKey();

  return (
    <View>
      <View style={styles.weekRow}>
        {WEEKDAYS.map((label, idx) => (
          <View key={`weekday-${idx}`} style={styles.cellWrapper}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell) => {
          if (!cell.dayNumber || !cell.dateKey) {
            return <View key={cell.key} style={styles.cellWrapper} />;
          }

          const log = logs[cell.dateKey];
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDateKey;
          const isMilestone = cell.dayNumber % 7 === 0 && log?.status === 'clean';

          let cellBg = theme.colors.surfaceElevated;
          let dotColor: string | null = null;

          if (log?.status === 'clean') {
            cellBg = `${theme.colors.streak}1A`;
            dotColor = isMilestone
              ? theme.colors.milestone
              : theme.colors.streak;
          } else if (log?.status === 'reset') {
            cellBg = `${theme.colors.reset}20`;
            dotColor = theme.colors.reset;
          }

          return (
            <View key={cell.key} style={styles.cellWrapper}>
              <Pressable
                onPress={() => onSelectDate(cell.dateKey as string)}
                style={[
                  styles.dayBadge,
                  {
                    backgroundColor: isSelected
                      ? `${theme.colors.primary}2A`
                      : cellBg,
                    borderRadius: theme.radii.sm,
                    borderWidth: isSelected || isToday ? 2 : 1,
                    borderColor: isSelected || isToday
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    styles.tabular,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {cell.dayNumber}
                </Text>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: dotColor ?? 'transparent',
                    },
                  ]}
                />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrapper: {
    width: '14.2857%',
    aspectRatio: 1,
    padding: 3,
  },
  dayBadge: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
