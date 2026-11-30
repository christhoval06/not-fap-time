export type TimeWindow = 'morning' | 'afternoon' | 'evening' | 'lateNight';

export type ConsistencyLevel = 'strong' | 'building' | 'low';

export interface TriggerInsights {
  challengingWindow: { window: TimeWindow; resetCount: number } | null;
  consistency: {
    checkedInDays: number;
    elapsedDays: number;
    rate: number;
    level: ConsistencyLevel;
  } | null;
}
