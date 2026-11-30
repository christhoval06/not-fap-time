import { launchImageLibrary } from 'react-native-image-picker';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { PhotoPicker } from '@features/profile/domain/repository/PhotoPicker';

/** Avatar is shown at most ~96pt, so 256px keeps the stored photo tiny. */
const AVATAR_PX = 256;

export class NativePhotoPicker implements PhotoPicker {
  async pickPhoto(): Promise<Result<string | null>> {
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        maxWidth: AVATAR_PX,
        maxHeight: AVATAR_PX,
        quality: 0.7,
        includeBase64: true,
        includeExtra: false,
      });
      if (response.didCancel) {
        return ok(null);
      }
      if (response.errorCode) {
        return err(
          new AppError(
            'UNKNOWN_ERROR',
            response.errorMessage ?? response.errorCode,
          ),
        );
      }
      const asset = response.assets?.[0];
      if (!asset?.base64) {
        return ok(null);
      }
      return ok(`data:${asset.type ?? 'image/jpeg'};base64,${asset.base64}`);
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not open photo library', e),
      );
    }
  }
}
