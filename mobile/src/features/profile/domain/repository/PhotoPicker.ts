import { Result } from '@core/errors/AppError';

/** Where the avatar photo comes from. */
export type PhotoSource = 'library' | 'camera';

export interface PhotoPicker {
  /**
   * Lets the user pick or take a photo and crop it to a 1:1 square.
   * Resolves to a local `file://` URI of the cropped JPEG, or null when the
   * user cancels.
   */
  pickPhoto(source: PhotoSource): Promise<Result<string | null>>;
}
