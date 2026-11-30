import { AppError, err } from '@core/errors/AppError';
import { FocusTag, isFocusTag } from '../entities/FocusTag';
import { FocusTagRepository } from '../repository/LeaderboardRepository';

export class SetFocusTagUseCase {
  constructor(private readonly repository: FocusTagRepository) {}

  execute(tag: FocusTag | null) {
    return tag === null || isFocusTag(tag)
      ? this.repository.setFocusTag(tag)
      : Promise.resolve(
          err(new AppError('VALIDATION_ERROR', 'Invalid focus tag')),
        );
  }
}
