import {
  encodePost,
  parsePost,
  encodeComment,
  parseComment,
} from '@features/feed/domain/entities/FeedPayload';
import {
  findPreviewUrl,
  publicHttpsHost,
} from '@features/feed/domain/entities/PreviewUrl';
import {
  isPreviewImage,
  fitsPreviewImage,
} from '@features/feed/domain/entities/PreviewImage';
import { parsePreviewHtml } from '@features/feed/data/models/parsePreviewHtml';

const maxImage = 'A'.repeat(109226) + 'A=';
const image = 'data:image/png;base64,AAAA';

it('round trips a trimmed versioned post and its attachments', () => {
  const fields = {
    text: ' Hello ',
    streakDay: 90,
    milestone: { days: 90 as const },
    link: { url: 'https://example.com/', image },
  };
  expect(parsePost(encodePost(fields))).toEqual({
    v: 1,
    ...fields,
    text: 'Hello',
  });
});

it('rejects unknown schemas, oversized posts and unsafe images', () => {
  expect(parsePost('{"v":2,"text":"Hello"}')).toBeNull();
  expect(parsePost('["Hello"]')).toBeNull();
  expect(() => encodePost({ text: 'a'.repeat(2001) })).toThrow();
  expect(
    parsePost(JSON.stringify({ v: 1, text: 'a', milestone: { days: 8 } })),
  ).toBeNull();
  expect(
    parsePost(
      JSON.stringify({
        v: 1,
        text: 'a',
        link: {
          url: 'https://example.com',
          image: 'https://example.com/image',
        },
      }),
    ),
  ).toBeNull();
});

it('round trips comments and rejects oversized or malformed comments', () => {
  expect(parseComment(encodeComment(' Hi '))).toEqual({ v: 1, text: 'Hi' });
  expect(parseComment('{"v":1,"text":31}')).toBeNull();
  expect(() => encodeComment('a'.repeat(501))).toThrow();
});

it.each([
  'http://example.com',
  'https://localhost',
  'https://localhost.test',
  'https://my.local',
  'https://192.168.1.1',
  'https://[::1]',
  'https://2130706433',
  'https://0x7f.0.0.1',
  'https://127.1',
  'https://example.com@127.0.0.1',
  'https://example.com\\@localhost',
  'https://example.com%2f.local',
  'https://box.home.arpa',
])('blocks an unsafe host or URL (%s)', url => {
  expect(publicHttpsHost(url)).toBeNull();
});

it('detects the first eligible HTTPS link and strips surrounding punctuation', () => {
  expect(
    findPreviewUrl(
      'http://abc.example https://box.local (https://www.example.org/a(b)). https://later.example',
    ),
  ).toBe('https://www.example.org/a(b)');
});

it('limits decoded bytes and permits only supported inline image types', () => {
  expect(isPreviewImage('data:image/png;base64,' + maxImage)).toBe(true);
  expect(isPreviewImage('data:image/png;base64,' + maxImage + 'AAAA')).toBe(
    false,
  );
  expect(isPreviewImage('data:image/svg+xml;base64,AAAA')).toBe(false);
  expect(isPreviewImage('data:image/png;base64,A=AA')).toBe(false);
  expect(fitsPreviewImage('81920', 81920)).toBe(true);
  expect(fitsPreviewImage('81921')).toBe(false);
  expect(fitsPreviewImage(null, 81921)).toBe(false);
});

it('parses OG tags regardless of case, quoting or attribute order', () => {
  const html = `<META content='Fish &amp; Chips &#x1f41f;' PROPERTY=OG:TITLE>
  <meta property="og:description" content="A > B &eacute; &hellip;">
  <meta property='og:site_name' content=' Site '>
  <meta content=https://example.com/a.jpg property=og:image>
  <title>Fallback</title>`;
  expect(parsePreviewHtml(html)).toEqual({
    title: 'Fish & Chips 🐟',
    description: 'A > B é …',
    siteName: 'Site',
    imageUrl: 'https://example.com/a.jpg',
  });
});

it('uses Twitter then HTML fallbacks, ignoring comments and raw script markup', () => {
  expect(
    parsePreviewHtml(`<!-- <meta property=og:title content=Wrong> -->
    <script>const x = '<meta name="twitter:title" content="Wrong">';</script>
    <meta name=twitter:title content=' Actual &copy; '>
    <meta name=description content=' Multi   word '><title>Fallback</title>`),
  ).toEqual({ title: 'Actual ©', description: 'Multi word' });
  expect(parsePreviewHtml('<title> This &lt; That </title>')).toEqual({
    title: 'This < That',
  });
});

it('truncates normalized metadata and skips HTTP images', () => {
  expect(
    parsePreviewHtml(`<title>${'a'.repeat(130)}</title>
    <meta name=twitter:description content="${'b'.repeat(310)}">
    <meta property=og:image content=http://example.com/img>
    <meta name=twitter:image content=https://example.net/img>`),
  ).toEqual({
    title: 'a'.repeat(120),
    description: 'b'.repeat(300),
    imageUrl: 'https://example.net/img',
  });
});
