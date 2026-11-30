/** The fixed set of daily anchor habits, in display order. */
export const ANCHOR_IDS = ['coldShower', 'mindfulness', 'noTriggers'] as const;

export type AnchorId = (typeof ANCHOR_IDS)[number];

/** How many days of anchor history are kept on device. */
export const ANCHOR_HISTORY_DAYS = 90;

/** Which anchors were completed on one local calendar day (YYYY-MM-DD). */
export interface DailyAnchorLog {
  dateKey: string;
  completed: AnchorId[];
}

export function isAnchorId(value: unknown): value is AnchorId {
  return (
    typeof value === 'string' && (ANCHOR_IDS as readonly string[]).includes(value)
  );
}

export function emptyAnchorLog(dateKey: string): DailyAnchorLog {
  return { dateKey, completed: [] };
}

/** Returns a new log with `id` flipped, keeping completed ids in display order. */
export function toggleAnchor(log: DailyAnchorLog, id: AnchorId): DailyAnchorLog {
  const isDone = log.completed.includes(id);
  const next = new Set(log.completed);
  if (isDone) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return {
    dateKey: log.dateKey,
    completed: ANCHOR_IDS.filter((a) => next.has(a)),
  };
}
