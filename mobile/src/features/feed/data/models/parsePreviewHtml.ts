import { decodeHTML, decodeHTMLAttribute } from 'entities';
import {
  PREVIEW_DESCRIPTION_LIMIT,
  PREVIEW_TITLE_LIMIT,
} from '../../domain/entities/FeedPayload';
import { publicHttpsHost } from '../../domain/entities/PreviewUrl';

const TAGS =
  /<!--(?:[\s\S]*?-->|[\s\S]*$)|<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'"<>])*?)>/gi;
const ATTRIBUTE =
  /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=`<>]+)))?/g;
const RAW_TEXT_TAGS = new Set([
  'script',
  'style',
  'textarea',
  'template',
  'noscript',
]);

function readAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>();
  for (const [, key, double, single, bare] of tag.matchAll(ATTRIBUTE)) {
    const name = key.toLowerCase();
    if (!attributes.has(name)) {
      attributes.set(
        name,
        decodeHTMLAttribute(double ?? single ?? bare ?? '').trim(),
      );
    }
  }
  return attributes;
}

function clean(value: string, max: number): string | undefined {
  const text = value.replace(/\s+/g, ' ').trim();
  // Avoid splitting a UTF-16 surrogate pair at the limit.
  return (
    text
      .slice(0, max)
      .replace(/[\ud800-\udbff]$/, '')
      .trimEnd() || undefined
  );
}

export interface PreviewMetadata {
  title?: string;
  description?: string;
  siteName?: string;
  imageUrl?: string;
}

export function parsePreviewHtml(html: string): PreviewMetadata {
  const tags = new RegExp(TAGS);
  const metadata = new Map<string, string>();
  let title = '';
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    const name = match[1]?.toLowerCase();
    if (name === 'title' || RAW_TEXT_TAGS.has(name)) {
      const closing = new RegExp(`</${name}\\s*>`, 'gi');
      closing.lastIndex = tags.lastIndex;
      const end = closing.exec(html);
      if (!end) break;
      if (name === 'title' && !title) {
        title = decodeHTML(html.slice(tags.lastIndex, end.index));
      }
      tags.lastIndex = closing.lastIndex;
    }
    if (name !== 'meta') continue;
    const attributes = readAttributes(match[2]);
    const key = (
      attributes.get('property') || attributes.get('name')
    )?.toLowerCase();
    const content = attributes.get('content');
    if (key && content && !metadata.has(key)) metadata.set(key, content);
  }

  const pick = (max: number, ...values: (string | undefined)[]) =>
    values.map(value => value && clean(value, max)).find(Boolean) || undefined;

  return {
    title: pick(
      PREVIEW_TITLE_LIMIT,
      metadata.get('og:title'),
      metadata.get('twitter:title'),
      title,
    ),
    description: pick(
      PREVIEW_DESCRIPTION_LIMIT,
      metadata.get('og:description'),
      metadata.get('twitter:description'),
      metadata.get('description'),
    ),
    siteName: pick(
      PREVIEW_TITLE_LIMIT,
      metadata.get('og:site_name'),
      metadata.get('twitter:site'),
    ),
    imageUrl: [
      'og:image',
      'og:image:secure_url',
      'twitter:image',
      'twitter:image:src',
    ]
      .map(key => metadata.get(key))
      .find(url => url && publicHttpsHost(url)),
  };
}
