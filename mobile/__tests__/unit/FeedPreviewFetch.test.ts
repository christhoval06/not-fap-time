import { FetchLinkPreview } from '@features/feed/data/datasources/FetchLinkPreview';

const page = 'https://example.org/page';
const picture = 'https://example.org/image.png';
const originalReader = Object.getOwnPropertyDescriptor(
  globalThis,
  'FileReader',
);

class TestFileReader {
  result: string | null = null;
  onloadend?: () => void;

  abort() {
    this.onloadend?.();
  }

  readAsText(blob: Blob) {
    void (blob as Blob & { text(): Promise<string> }).text().then(text => {
      this.result = text;
      this.onloadend?.();
    });
  }

  readAsDataURL(blob: Blob) {
    void (blob as Blob & { arrayBuffer(): Promise<ArrayBuffer> })
      .arrayBuffer()
      .then(bytes => {
        const encode = (
          globalThis as typeof globalThis & { btoa(value: string): string }
        ).btoa;
        const binary = Array.from(new Uint8Array(bytes), byte =>
          String.fromCharCode(byte),
        ).join('');
        this.result = `data:${blob.type};base64,${encode(binary)}`;
        this.onloadend?.();
      });
  }
}

function response(url: string, body: string, type: string, length?: number) {
  const result = new Response(body, {
    headers: {
      'content-type': type,
      ...(length ? { 'content-length': String(length) } : {}),
    },
  });
  Object.defineProperty(result, 'url', { value: url });
  return result;
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'FileReader', {
    configurable: true,
    value: TestFileReader,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  if (originalReader)
    Object.defineProperty(globalThis, 'FileReader', originalReader);
  else Reflect.deleteProperty(globalThis, 'FileReader');
});

it('returns encrypted-payload-ready data downloaded on the sender’s phone', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      response(
        'https://example.net/redirected',
        `<title>Example</title><meta property=og:image content="${picture}">`,
        'text/html; charset=utf-8',
      ),
    )
    .mockResolvedValueOnce(response(picture, 'preview', 'image/png'));
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toMatchObject({
    url: page,
    title: 'Example',
    image: 'data:image/png;base64,cHJldmlldw==',
  });
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    page,
    expect.objectContaining({ redirect: 'follow', credentials: 'omit' }),
  );
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    picture,
    expect.objectContaining({ credentials: 'omit' }),
  );
});

it('rejects non-HTML and unsafe redirect results without reading them', async () => {
  const redirect = response(
    'https://127.0.0.1/x',
    '<title>Private</title>',
    'text/html',
  );
  const nonHtml = response(page, 'Text', 'text/plain');
  const redirectBlob = jest.spyOn(redirect, 'blob');
  const nonHtmlBlob = jest.spyOn(nonHtml, 'blob');
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(redirect)
    .mockResolvedValueOnce(nonHtml);
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toBeUndefined();
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toBeUndefined();
  expect(redirectBlob).not.toHaveBeenCalled();
  expect(nonHtmlBlob).not.toHaveBeenCalled();
});

it('parses only the first 512 KiB and skips images too large to embed', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      response(
        page,
        ' '.repeat(512 * 1024) + '<title>Too late</title>',
        'text/html',
      ),
    );
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toMatchObject({ title: undefined });

  const html = `<title>Example</title><meta property=og:image content="${picture}">`;
  const declaredTooLarge = response(picture, 'small body', 'image/jpeg', 81921);
  const getBlob = jest.spyOn(declaredTooLarge, 'blob');
  fetch
    .mockResolvedValueOnce(response(page, html, 'text/html'))
    .mockResolvedValueOnce(declaredTooLarge);
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toMatchObject({ title: 'Example', image: undefined });
  expect(getBlob).not.toHaveBeenCalled();

  fetch
    .mockResolvedValueOnce(response(page, html, 'text/html'))
    .mockResolvedValueOnce(response(picture, 'x'.repeat(81921), 'image/webp'));
  await expect(
    new FetchLinkPreview().fetchPreview(page),
  ).resolves.toMatchObject({ title: 'Example', image: undefined });
});

it('aborts a slow request after six seconds', async () => {
  jest.useFakeTimers();
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => new Promise(() => {}));
  const preview = new FetchLinkPreview().fetchPreview(page);
  jest.advanceTimersByTime(6000);
  await expect(preview).resolves.toBeUndefined();
  expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
});

it('cancels the request when its draft link is removed', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => new Promise(() => {}));
  const controller = new AbortController();
  const preview = new FetchLinkPreview().fetchPreview(page, controller.signal);
  controller.abort();
  await expect(preview).resolves.toBeUndefined();
  expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
});
