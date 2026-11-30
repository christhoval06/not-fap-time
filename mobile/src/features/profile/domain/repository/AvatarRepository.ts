import { Result } from '@core/errors/AppError';
import { Avatar } from '../entities/Avatar';

export interface AvatarRepository {
  getAvatar(): Promise<Result<Avatar>>;
  saveAvatar(avatar: Avatar): Promise<Result<Avatar>>;
}
