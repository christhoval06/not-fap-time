/**
 * Feature flags. Flip a value to turn a finished-but-hidden feature on.
 *
 * avatarPhotos: lets users pick (library) or take (camera) a square photo as
 * their avatar. It is uploaded to Firebase Storage and shown to other members,
 * including on the leaderboard.
 * Off: avatars are icon + color only (fully anonymous), and any saved photo,
 * yours or another member's, is shown as the default icon. Nothing is deleted.
 */
export const featureFlags = {
  avatarPhotos: true,
} as const;
