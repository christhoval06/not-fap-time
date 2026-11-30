import { ok, Result } from '@core/errors/AppError';
import { ChallengeWithProgress } from '../entities/ChallengeWithProgress';
import { ChallengeCatalogRepository } from '../repository/ChallengeCatalogRepository';
import { ChallengeParticipationRepository } from '../repository/ChallengeParticipationRepository';

const participationOrder = { active: 0, notJoined: 1, completed: 2 };

export class GetChallengesUseCase {
  constructor(
    private readonly catalog: ChallengeCatalogRepository,
    private readonly participation: ChallengeParticipationRepository,
    private readonly todayEpochDay: () => number,
  ) {}

  async execute(): Promise<Result<ChallengeWithProgress[]>> {
    const [catalog, progress] = await Promise.all([
      this.catalog.getActiveChallenges(),
      this.participation.getMyProgress(),
    ]);
    if (!catalog.ok) {
      return catalog;
    }
    if (!progress.ok) {
      return progress;
    }

    const today = this.todayEpochDay();
    const byId = new Map(progress.data.map(item => [item.challengeId, item]));
    const visible = catalog.data
      .map((challenge): ChallengeWithProgress => {
        const joined = byId.get(challenge.id);
        return {
          ...challenge,
          participation: joined?.status ?? 'notJoined',
          progress: joined?.progress ?? 0,
          doneToday:
            challenge.type === 'daily' && joined?.lastCountedDay === today,
          isEnded: challenge.endDay < today,
          daysLeft: Math.max(0, challenge.endDay - today + 1),
        };
      })
      .filter(
        challenge =>
          !challenge.isEnded || challenge.participation === 'completed',
      )
      .sort(
        (a, b) =>
          participationOrder[a.participation] -
            participationOrder[b.participation] || a.endDay - b.endDay,
      );
    return ok(visible);
  }
}
