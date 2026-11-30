import {
  ANCHOR_HISTORY_DAYS,
  AnchorId,
  DailyAnchorLog,
  emptyAnchorLog,
  isAnchorId,
} from '@features/anchors/domain/entities/DailyAnchors';

/** Stored JSON shape: completed anchor ids keyed by YYYY-MM-DD. Versioned for future changes. */
export interface DailyAnchorsModel {
  v: 1;
  days: Record<string, AnchorId[]>;
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Parses stored JSON, dropping anything malformed instead of failing. */
export function anchorsModelFromJson(raw: string | null): DailyAnchorsModel {
  const model: DailyAnchorsModel = { v: 1, days: {} };
  if (!raw) {
    return model;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DailyAnchorsModel>;
    if (!parsed.days || typeof parsed.days !== 'object') {
      return model;
    }
    for (const [dateKey, ids] of Object.entries(parsed.days)) {
      if (DATE_KEY.test(dateKey) && Array.isArray(ids)) {
        model.days[dateKey] = ids.filter(isAnchorId);
      }
    }
    return model;
  } catch {
    return model;
  }
}

export function logFromModel(
  model: DailyAnchorsModel,
  dateKey: string,
): DailyAnchorLog {
  const completed = model.days[dateKey];
  return completed ? { dateKey, completed: [...completed] } : emptyAnchorLog(dateKey);
}

/** Writes `log` into the model and keeps only the newest ANCHOR_HISTORY_DAYS days. */
export function withLog(
  model: DailyAnchorsModel,
  log: DailyAnchorLog,
): DailyAnchorsModel {
  const days = { ...model.days };
  if (log.completed.length > 0) {
    days[log.dateKey] = [...log.completed];
  } else {
    delete days[log.dateKey];
  }
  const kept = Object.keys(days).sort().slice(-ANCHOR_HISTORY_DAYS);
  return {
    v: 1,
    days: Object.fromEntries(kept.map((k) => [k, days[k]])),
  };
}
