import { AppError, err, ok, Result } from '@core/errors/AppError';
import { isLocalPhoto, isValidAvatar, PhotoAvatar } from '../entities/Avatar';
import { PhotoPicker, PhotoSource } from '../repository/PhotoPicker';

/** Picks or takes a square photo and returns a candidate avatar; saving is a separate step. */
export class PickAvatarPhotoUseCase {
  constructor(private readonly picker: PhotoPicker) {}

  async execute(source: PhotoSource): Promise<Result<PhotoAvatar | null>> {
    const picked = await this.picker.pickPhoto(source);
    if (!picked.ok) {
      return picked;
    }
    if (picked.data === null) {
      return ok(null);
    }
    const avatar: PhotoAvatar = { kind: 'photo', uri: picked.data };
    if (!isLocalPhoto(avatar) || !isValidAvatar(avatar)) {
      return err(new AppError('VALIDATION_ERROR', 'Unsupported photo'));
    }
    return ok(avatar);
  }
}
