import ImageCropPicker, { Image } from 'react-native-image-crop-picker';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AVATAR_PHOTO_PX } from '@features/profile/domain/entities/Avatar';
import {
  PhotoPicker,
  PhotoSource,
} from '@features/profile/domain/repository/PhotoPicker';

const CANCELLED = 'E_PICKER_CANCELLED';

const OPTIONS = {
  mediaType: 'photo',
  cropping: true,
  width: AVATAR_PHOTO_PX,
  height: AVATAR_PHOTO_PX,
  cropperCircleOverlay: true,
  forceJpg: true,
  compressImageQuality: 0.8,
  includeBase64: false,
  includeExif: false,
  writeTempFile: true,
} as const;

/** iOS returns a bare path; Android returns a `file://` URI. */
function toFileUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

/** Library or camera, always cropped to a 1:1 square JPEG. */
export class NativePhotoPicker implements PhotoPicker {
  async pickPhoto(source: PhotoSource): Promise<Result<string | null>> {
    try {
      const image: Image =
        source === 'camera'
          ? await ImageCropPicker.openCamera(OPTIONS)
          : await ImageCropPicker.openPicker(OPTIONS);
      return ok(toFileUri(image.path));
    } catch (e) {
      if ((e as { code?: string } | null)?.code === CANCELLED) {
        return ok(null);
      }
      return err(
        new AppError(
          'UNKNOWN_ERROR',
          source === 'camera'
            ? 'Could not open camera'
            : 'Could not open photos',
          e,
        ),
      );
    }
  }
}
