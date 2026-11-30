import { isPreviewImage } from './PreviewImage';
import { publicHttpsHost } from './PreviewUrl';

export const POST_TEXT_LIMIT = 2000;
export const COMMENT_TEXT_LIMIT = 500;
export const PREVIEW_TITLE_LIMIT = 120;
export const PREVIEW_DESCRIPTION_LIMIT = 300;
export const MILESTONE_DAYS = [7, 30, 60, 90, 180, 365] as const;

export type MilestoneDay = (typeof MILESTONE_DAYS)[number];

export interface LinkPreview {
  url: string;
  title?: string;
  description?: string;
  siteName?: string;
  image?: string;
}

export interface CommentPayload {
  v: 1;
  text: string;
}

export interface PostPayload extends CommentPayload {
  streakDay?: number;
  milestone?: { days: MilestoneDay };
  link?: LinkPreview;
}

export function milestoneDay(value: unknown): MilestoneDay | undefined {
  return MILESTONE_DAYS.find(day => day === value);
}

function record(input: unknown): Record<string, unknown> | undefined {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : undefined;
}

function parseObject(json: string): Record<string, unknown> | undefined {
  try {
    return record(JSON.parse(json));
  } catch {
    return undefined;
  }
}

function optionalText(
  value: unknown,
  max: number,
): value is string | undefined {
  return (
    value === undefined || (typeof value === 'string' && value.length <= max)
  );
}

function parseLink(value: unknown): LinkPreview | null {
  const link = record(value);
  if (!link) return null;
  const { url, title, description, siteName, image } = link;
  if (
    typeof url !== 'string' ||
    !publicHttpsHost(url) ||
    !optionalText(title, PREVIEW_TITLE_LIMIT) ||
    !optionalText(siteName, PREVIEW_TITLE_LIMIT) ||
    !optionalText(description, PREVIEW_DESCRIPTION_LIMIT) ||
    (image !== undefined && !isPreviewImage(image))
  )
    return null;
  return { url, title, description, siteName, image };
}

function parseText(
  raw: Record<string, unknown>,
  max: number,
): string | undefined {
  if (raw.v !== 1 || typeof raw.text !== 'string') return undefined;
  const text = raw.text.trim();
  return text && text.length <= max ? text : undefined;
}

export function parsePost(json: string): PostPayload | null {
  const raw = parseObject(json);
  if (!raw) return null;
  const text = parseText(raw, POST_TEXT_LIMIT);
  const { streakDay, milestone, link } = raw;
  const days = milestoneDay(record(milestone)?.days);
  const preview = link === undefined ? undefined : parseLink(link);
  if (
    !text ||
    (streakDay !== undefined &&
      (typeof streakDay !== 'number' ||
        !Number.isSafeInteger(streakDay) ||
        streakDay < 0)) ||
    (milestone !== undefined && days === undefined) ||
    preview === null
  )
    return null;
  return {
    v: 1,
    text,
    ...(streakDay !== undefined ? { streakDay } : {}),
    ...(days !== undefined ? { milestone: { days } } : {}),
    ...(preview ? { link: preview } : {}),
  };
}

export function parseComment(json: string): CommentPayload | null {
  const raw = parseObject(json);
  const text = raw && parseText(raw, COMMENT_TEXT_LIMIT);
  return text ? { v: 1, text } : null;
}

export function encodePost(input: Omit<PostPayload, 'v'>): string {
  const post = parsePost(JSON.stringify({ ...input, v: 1 }));
  if (!post) throw new Error('Invalid post');
  return JSON.stringify(post);
}

export function encodeComment(text: string): string {
  const comment = parseComment(JSON.stringify({ v: 1, text }));
  if (!comment) throw new Error('Invalid comment');
  return JSON.stringify(comment);
}
