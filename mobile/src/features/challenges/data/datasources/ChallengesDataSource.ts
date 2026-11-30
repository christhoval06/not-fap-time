export interface ChallengeDocument {
  id: string;
  data: Record<string, unknown>;
}

export interface ChallengesDataSource {
  getActiveChallenges(): Promise<ChallengeDocument[]>;
  getProgress(uid: string): Promise<ChallengeDocument[]>;
  join(uid: string, id: string): Promise<void>;
  leave(uid: string, id: string): Promise<void>;
  getPointsSummary(uid: string): Promise<Record<string, unknown> | undefined>;
}
