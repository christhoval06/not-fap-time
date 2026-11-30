import { AppError, err, Result } from '@core/errors/AppError';
import { Avatar, isValidAvatar } from '../entities/Avatar';
import { AvatarRepository } from '../repository/AvatarRepository';

export class SaveAvatarUseCase {
  constructor(private readonly repository: AvatarRepository) {}

  async execute(avatar: Avatar): Promise<Result<Avatar>> {
    if (!isValidAvatar(avatar)) {
      return err(new AppError('VALIDATION_ERROR', 'Invalid avatar'));
    }
    return this.repository.saveAvatar(avatar);
  }
}
