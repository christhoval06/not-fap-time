import { Result } from '@core/errors/AppError';
import { Avatar } from '../entities/Avatar';
import { AvatarRepository } from '../repository/AvatarRepository';

export class GetAvatarUseCase {
  constructor(private readonly repository: AvatarRepository) {}

  execute(): Promise<Result<Avatar>> {
    return this.repository.getAvatar();
  }
}
