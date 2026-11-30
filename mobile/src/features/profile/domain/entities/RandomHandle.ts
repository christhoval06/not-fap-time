/**
 * Random starter usernames such as "Calm_Falcon482". Every result passes
 * findHandleProblem(): 3–20 chars, letters/digits/_, no reserved prefix.
 */
const ADJECTIVES = [
  'Calm', 'Iron', 'Silent', 'Steady', 'Brave', 'Bold', 'Clear', 'Stoic',
  'Noble', 'Swift', 'Solid', 'Rising', 'True', 'Quiet', 'Keen', 'Focused',
];
const NOUNS = [
  'Falcon', 'Wolf', 'Oak', 'River', 'Summit', 'Anchor', 'Ember', 'Harbor',
  'Stone', 'Hawk', 'Lion', 'Cedar', 'Comet', 'Ridge', 'Tide', 'Forge',
];

/** `random` returns [0, 1), like Math.random. */
export function generateRandomHandle(random: () => number = Math.random): string {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const number = 100 + Math.floor(random() * 900);
  return `${pick(ADJECTIVES)}_${pick(NOUNS)}${number}`;
}
