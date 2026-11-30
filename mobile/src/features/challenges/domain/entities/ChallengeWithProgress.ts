import { Challenge } from './Challenge';
import { ChallengeProgress } from './ChallengeProgress';

export interface ChallengeWithProgress extends Challenge {
  participation: 'notJoined' | ChallengeProgress['status'];
  progress: number;
  doneToday: boolean;
  isEnded: boolean;
  daysLeft: number;
}
