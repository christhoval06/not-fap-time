const MAX_IMAGE_BYTES = 80 * 1024;
const IMAGE_DATA_URI =
  /^data:image\/(?:jpeg|png|webp);base64,([a-zA-Z0-9+/]+={0,2})$/;

export function fitsPreviewImage(
  contentLength: string | null,
  size?: number,
): boolean {
  const declaredSize = contentLength === null ? 0 : Number(contentLength);
  return (
    declaredSize <= MAX_IMAGE_BYTES &&
    (size === undefined || (size > 0 && size <= MAX_IMAGE_BYTES))
  );
}

export function isPreviewImage(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    value.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 24
  ) {
    return false;
  }
  const base64 = IMAGE_DATA_URI.exec(value)?.[1];
  if (!base64 || value !== value.trim() || base64.length % 4 !== 0)
    return false;
  const padding = base64.endsWith('==') ? 2 : Number(base64.endsWith('='));
  return fitsPreviewImage(null, (base64.length / 4) * 3 - padding);
}
