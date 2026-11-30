import type { LinkPreviewFetcher } from '../../domain/repository/LinkPreviewFetcher';
import {
  fitsPreviewImage,
  isPreviewImage,
} from '../../domain/entities/PreviewImage';
import { publicHttpsHost } from '../../domain/entities/PreviewUrl';
import { parsePreviewHtml } from '../models/parsePreviewHtml';

const TIMEOUT_MS = 6000;
const MAX_HTML_BYTES = 512 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function contentType(response: Response) {
  return response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase();
}

async function fetchPublic(url: string, signal: AbortSignal, accept: string) {
  if (!publicHttpsHost(url)) return undefined;
  const options: RequestInit & { redirect: 'follow' } = {
    signal,
    redirect: 'follow',
    credentials: 'omit',
    headers: { Accept: accept },
  };
  const response = await fetch(url, options);
  // Native networking follows redirects. Reject data from an unsafe final URL.
  return response.ok && publicHttpsHost(response.url) ? response : undefined;
}

async function withTimeout<T>(
  parent: AbortSignal | undefined,
  task: (signal: AbortSignal) => Promise<T>,
): Promise<T | undefined> {
  if (parent?.aborted) return undefined;
  const controller = new AbortController();
  let resolveAbort: () => void = () => {};
  const aborted = new Promise<undefined>(resolve => {
    resolveAbort = () => resolve(undefined);
  });
  const abort = () => {
    controller.abort();
    resolveAbort();
  };
  parent?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, TIMEOUT_MS);
  try {
    return await Promise.race([task(controller.signal), aborted]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
    parent?.removeEventListener('abort', abort);
  }
}

function readBlob(
  blob: Blob,
  mode: 'text' | 'dataUrl',
  signal: AbortSignal,
  encoding?: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('Preview cancelled'));
      return;
    }
    const reader = new FileReader();
    const abort = () => reader.abort();
    signal.addEventListener('abort', abort);
    reader.onloadend = () => {
      signal.removeEventListener('abort', abort);
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Preview data unavailable'));
    };
    if (mode === 'text') reader.readAsText(blob, encoding);
    else reader.readAsDataURL(blob);
  });
}

function closeBlob(blob: Blob) {
  // React Native registers native Blob resources until closed or collected.
  (blob as Blob & { close?: () => void }).close?.();
}

async function fetchHtml(url: string, signal: AbortSignal) {
  const response = await fetchPublic(url, signal, 'text/html');
  if (!response || contentType(response) !== 'text/html') return undefined;
  const blob = await response.blob();
  const contentTypeHeader = response.headers.get('content-type') ?? '';
  const charset = /;\s*charset\s*=\s*["']?([a-z\d_-]+)/i.exec(
    contentTypeHeader,
  )?.[1];
  try {
    const encodings =
      charset && charset.toLowerCase() !== 'utf-8'
        ? [charset, 'utf-8']
        : ['utf-8'];
    for (const encoding of encodings) {
      // The byte cap can split the final UTF-8 sequence. Native iOS decoding
      // rejects that slice, so retry with up to three trailing bytes removed.
      const retries =
        blob.size > MAX_HTML_BYTES && encoding === 'utf-8' ? 3 : 0;
      for (let trim = 0; trim <= retries && !signal.aborted; trim++) {
        const head = blob.slice(0, MAX_HTML_BYTES - trim);
        try {
          return await readBlob(head, 'text', signal, encoding);
        } catch {
          // Try the next byte boundary or the default encoding.
        } finally {
          closeBlob(head);
        }
      }
    }
    return undefined;
  } finally {
    closeBlob(blob);
  }
}

async function fetchImage(url: string, signal: AbortSignal) {
  const response = await fetchPublic(
    url,
    signal,
    'image/jpeg,image/png,image/webp',
  );
  const mime = response && contentType(response);
  const length = response?.headers.get('content-length') ?? null;
  if (!response || !mime || !IMAGE_TYPES.has(mime) || !fitsPreviewImage(length))
    return undefined;

  const blob = await response.blob();
  try {
    if (!fitsPreviewImage(length, blob.size)) return undefined;
    const encoded = await readBlob(blob, 'dataUrl', signal);
    // Some servers send MIME parameters. Use the content type we already checked.
    const base64 = /^data:[^,]*;base64,([\s\S]+)$/.exec(encoded)?.[1];
    const image = base64 ? `data:${mime};base64,${base64}` : undefined;
    return isPreviewImage(image) ? image : undefined;
  } finally {
    closeBlob(blob);
  }
}

export class FetchLinkPreview implements LinkPreviewFetcher {
  async fetchPreview(url: string, signal?: AbortSignal) {
    const html = await withTimeout(signal, timed => fetchHtml(url, timed));
    if (html === undefined || signal?.aborted) return undefined;
    const { imageUrl, ...metadata } = parsePreviewHtml(html);
    const image = imageUrl
      ? await withTimeout(signal, timed => fetchImage(imageUrl, timed))
      : undefined;
    return signal?.aborted ? undefined : { url, ...metadata, image };
  }
}
