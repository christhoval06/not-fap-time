export interface ChallengeProgress {
  challengeId: string;
  progress: number;
  status: 'active' | 'completed';
  lastCountedDay: number | null;
  completedAt: Date | null;
}
