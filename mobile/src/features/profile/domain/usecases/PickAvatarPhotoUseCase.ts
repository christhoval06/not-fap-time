import { AppError, err, ok, Result } from '@core/errors/AppError';
import { isValidAvatar, PhotoAvatar } from '../entities/Avatar';
import { PhotoPicker } from '../repository/PhotoPicker';

/** Opens the photo library and returns a candidate avatar; saving is a separate step. */
export class PickAvatarPhotoUseCase {
  constructor(private readonly picker: PhotoPicker) {}

  async execute(): Promise<Result<PhotoAvatar | null>> {
    const picked = await this.picker.pickPhoto();
    if (!picked.ok) {
      return picked;
    }
    if (picked.data === null) {
      return ok(null);
    }
    const avatar: PhotoAvatar = { kind: 'photo', uri: picked.data };
    if (!isValidAvatar(avatar)) {
      return err(
        new AppError('VALIDATION_ERROR', 'Photo is too large or unsupported'),
      );
    }
    return ok(avatar);
  }
}
