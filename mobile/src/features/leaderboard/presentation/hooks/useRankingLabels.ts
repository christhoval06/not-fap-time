import { useTranslation } from 'react-i18next';
import {
  isRankedThisMonth,
  LeaderboardEntry,
  LeaderboardMetric,
  METRIC_FIELDS,
} from '../../domain/entities/LeaderboardEntry';

import { RowBadge } from '../../domain/entities/LeaderboardStanding';
export function useRankingLabels() {
  const { t } = useTranslation();
  const detail = (text: string) =>
    t('leaderboard.rowLabelDetail', { value: text });
  return {
    rowLabel(
      entry: LeaderboardEntry,
      value: string,
      badge: RowBadge | null,
      focus?: string,
    ) {
      return t('leaderboard.rowLabel', {
        rank: entry.rank,
        handle: entry.handle,
        value,
        badge: badge ? detail(t(`leaderboard.badges.${badge}`)) : '',
        focus: focus ? detail(focus) : '',
      });
    },
    metricValue(
      entry: LeaderboardEntry,
      metric: LeaderboardMetric,
      monthKey?: string,
    ) {
      if (
        metric === 'monthly' &&
        monthKey !== undefined &&
        !isRankedThisMonth(entry, monthKey)
      ) {
        return t('leaderboard.unranked');
      }
      const count = entry[METRIC_FIELDS[metric]] ?? 0;
      return t(
        metric === 'points' ? 'leaderboard.pointValue' : 'leaderboard.dayValue',
        { count },
      );
    },
  };
}
