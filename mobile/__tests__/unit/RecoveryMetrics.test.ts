import en from '@core/l10n/locales/en.json';
import {
  buildRecoveryMetric,
  buildRecoveryMetrics,
  RECOVERY_METRIC_ORDER,
  RECOVERY_THRESHOLDS,
  RecoveryStage,
} from '@features/streak/domain/entities/RecoveryMetrics';

describe('buildRecoveryMetrics', () => {
  it('starts every metric at zero on day 0', () => {
    const metrics = buildRecoveryMetrics(0);
    expect(metrics.map((m) => m.id)).toEqual(RECOVERY_METRIC_ORDER);
    for (const m of metrics) {
      expect(m.stage).toBe('starting');
      expect(m.progress).toBe(0);
      expect(m.percent).toBe(0);
    }
  });

  it('moves each metric through its stages at its thresholds', () => {
    for (const id of RECOVERY_METRIC_ORDER) {
      const t = RECOVERY_THRESHOLDS[id];
      const at = (d: number) => buildRecoveryMetric(id, d).stage;
      expect(at(t.building - 1)).toBe('starting');
      expect(at(t.building)).toBe('building');
      expect(at(t.strong - 1)).toBe('building');
      expect(at(t.strong)).toBe('strong');
      expect(at(t.peak - 1)).toBe('strong');
      expect(at(t.peak)).toBe('peak');
    }
  });

  it('keeps growing past day 30', () => {
    const day30 = buildRecoveryMetrics(30);
    const day60 = buildRecoveryMetrics(60);
    for (const id of ['clarity', 'dopamine'] as const) {
      const a = day30.find((m) => m.id === id)!;
      const b = day60.find((m) => m.id === id)!;
      expect(b.percent).toBeGreaterThan(a.percent);
    }
  });

  it('caps progress at 100% once the horizon is reached', () => {
    for (const m of buildRecoveryMetrics(365)) {
      expect(m.progress).toBe(1);
      expect(m.percent).toBe(100);
      expect(m.stage).toBe('peak');
    }
  });

  it('computes progress against each metric horizon', () => {
    const energy = buildRecoveryMetric('energy', 30);
    expect(energy.progress).toBeCloseTo(30 / RECOVERY_THRESHOLDS.energy.peak);
    expect(energy.percent).toBe(50);
  });

  it('treats negative, fractional, and invalid days safely', () => {
    expect(buildRecoveryMetric('sleep', -5).percent).toBe(0);
    expect(buildRecoveryMetric('sleep', Number.NaN).stage).toBe('starting');
    expect(buildRecoveryMetric('sleep', 4.9).stage).toBe('starting');
  });

  it('has a translation for every metric and stage', () => {
    const stages: RecoveryStage[] = ['starting', 'building', 'strong', 'peak'];
    const metrics = en.metrics as unknown as Record<
      string,
      { label?: string; stages?: Record<string, string> }
    >;
    for (const id of RECOVERY_METRIC_ORDER) {
      expect(metrics[id]?.label).toBeTruthy();
      for (const stage of stages) {
        expect(metrics[id]?.stages?.[stage]).toBeTruthy();
      }
    }
  });
});
