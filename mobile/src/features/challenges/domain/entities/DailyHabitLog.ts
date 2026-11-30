import { ChallengeProgress } from './ChallengeProgress';

export interface DailyHabitLog {
  awarded: number;
  bonus: number;
  total: number;
  progress: number;
  status: ChallengeProgress['status'];
}
