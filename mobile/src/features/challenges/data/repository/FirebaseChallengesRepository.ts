import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Challenge } from '../../domain/entities/Challenge';
import { ChallengeProgress } from '../../domain/entities/ChallengeProgress';
import { ChallengeCatalogRepository } from '../../domain/repository/ChallengeCatalogRepository';
import { ChallengeParticipationRepository } from '../../domain/repository/ChallengeParticipationRepository';
import { PointsRepository } from '../../domain/repository/PointsRepository';
import { ChallengesDataSource } from '../datasources/ChallengesDataSource';
import { ChallengeModel } from '../models/ChallengeModel';
import { ChallengeProgressModel } from '../models/ChallengeProgressModel';
import { PointsSummaryModel } from '../models/PointsSummaryModel';

export class FirebaseChallengesRepository
  implements
    ChallengeCatalogRepository,
    ChallengeParticipationRepository,
    PointsRepository
{
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly dataSource: ChallengesDataSource,
  ) {}

  getActiveChallenges(): Promise<Result<Challenge[]>> {
    return this.withSignedInUser('Could not load challenges', async () => {
      const docs = await this.dataSource.getActiveChallenges();
      return docs.flatMap(({ id, data }) => {
        const challenge = ChallengeModel.fromRaw(id, data);
        return challenge ? [challenge] : [];
      });
    });
  }

  getMyProgress(): Promise<Result<ChallengeProgress[]>> {
    return this.withSignedInUser(
      'Could not load challenge progress',
      async uid => {
        const docs = await this.dataSource.getProgress(uid);
        return docs.map(({ id, data }) =>
          ChallengeProgressModel.fromRaw(id, data),
        );
      },
    );
  }

  join(id: string): Promise<Result<void>> {
    return this.withSignedInUser('Could not join challenge', uid =>
      this.dataSource.join(uid, id),
    );
  }

  leave(id: string): Promise<Result<void>> {
    return this.withSignedInUser('Could not leave challenge', uid =>
      this.dataSource.leave(uid, id),
    );
  }

  getMyPoints(): Promise<Result<number>> {
    return this.withSignedInUser('Could not load points', async uid =>
      PointsSummaryModel.fromRaw(await this.dataSource.getPointsSummary(uid)),
    );
  }

  private async withSignedInUser<T>(
    message: string,
    operation: (uid: string) => Promise<T>,
  ): Promise<Result<T>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }
    try {
      return ok(await operation(authResult.data));
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', message, error));
    }
  }
}
