/**
 * Feature flags. Flip a value to turn a finished-but-hidden feature on.
 *
 * avatarPhotos: lets users pick a photo from their library as their avatar.
 * Off: avatars are icon + color only (fully anonymous), and any photo saved
 * earlier is shown as the default icon. The stored photo is not deleted.
 */
export const featureFlags = {
  avatarPhotos: false,
} as const;
