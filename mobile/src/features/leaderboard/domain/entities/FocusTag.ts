export const FOCUS_TAGS = [
  'defender',
  'pillar',
  'gymMonk',
  'deepWork',
  'aerobic',
  'biohacker',
  'ascending',
  'reader',
  'stoic',
  'builder',
] as const;

export type FocusTag = (typeof FOCUS_TAGS)[number];

export function isFocusTag(value: unknown): value is FocusTag {
  return FOCUS_TAGS.some(tag => tag === value);
}
