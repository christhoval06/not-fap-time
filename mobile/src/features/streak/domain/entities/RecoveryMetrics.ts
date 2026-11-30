/**
 * Recovery metrics are motivational estimates derived from the current streak
 * length. They are not measurements: each metric moves through four stages and
 * fills toward its own horizon, so the numbers keep changing well past day 30.
 */

export type RecoveryMetricId = 'energy' | 'clarity' | 'dopamine' | 'sleep';

export type RecoveryStage = 'starting' | 'building' | 'strong' | 'peak';

export interface RecoveryMetric {
  id: RecoveryMetricId;
  stage: RecoveryStage;
  /** 0..1 progress toward the metric's horizon. */
  progress: number;
  /** progress as a whole percentage, 0..100. */
  percent: number;
}

interface StageThresholds {
  /** Day the metric enters `building`. */
  building: number;
  /** Day the metric enters `strong`. */
  strong: number;
  /** Day the metric reaches `peak`; also the progress horizon. */
  peak: number;
}

export const RECOVERY_THRESHOLDS: Record<RecoveryMetricId, StageThresholds> = {
  energy: { building: 3, strong: 14, peak: 60 },
  clarity: { building: 7, strong: 30, peak: 90 },
  dopamine: { building: 14, strong: 45, peak: 90 },
  sleep: { building: 5, strong: 21, peak: 45 },
};

export const RECOVERY_METRIC_ORDER: RecoveryMetricId[] = [
  'energy',
  'clarity',
  'dopamine',
  'sleep',
];

function stageFor(days: number, t: StageThresholds): RecoveryStage {
  if (days >= t.peak) {
    return 'peak';
  }
  if (days >= t.strong) {
    return 'strong';
  }
  if (days >= t.building) {
    return 'building';
  }
  return 'starting';
}

export function buildRecoveryMetric(
  id: RecoveryMetricId,
  days: number,
): RecoveryMetric {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;
  const thresholds = RECOVERY_THRESHOLDS[id];
  const progress = Math.min(safeDays / thresholds.peak, 1);
  return {
    id,
    stage: stageFor(safeDays, thresholds),
    progress,
    percent: Math.round(progress * 100),
  };
}

export function buildRecoveryMetrics(days: number): RecoveryMetric[] {
  return RECOVERY_METRIC_ORDER.map((id) => buildRecoveryMetric(id, days));
}
