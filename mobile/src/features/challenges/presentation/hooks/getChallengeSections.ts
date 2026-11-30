import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';

export interface ChallengeSection {
  key: 'daily' | 'streak';
  data: ChallengeWithProgress[];
}

export function getChallengeSections(
  challenges: ChallengeWithProgress[],
): ChallengeSection[] {
  const daily: ChallengeSection = { key: 'daily', data: [] };
  const streak: ChallengeSection = { key: 'streak', data: [] };
  for (const challenge of challenges) {
    const section = challenge.type === 'daily' ? daily : streak;
    section.data.push(challenge);
  }
  return [daily, streak].filter(section => section.data.length > 0);
}
