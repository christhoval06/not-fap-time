/** Default pseudonym for members without a username. Mirrors firestore.rules. */
export function buildAnonymousHandle(uid: string): string {
  return `Vanguard-${uid.slice(0, 4).toUpperCase()}`;
}
