const HTTPS_URL = /^https:\/\/([a-z\d.-]+)(?::(\d{1,5}))?(?:[/?#][^\s\\]*)?$/i;
const DNS_LABEL = /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i;
const PUBLIC_SUFFIX = /^(?:[a-z]{2,63}|xn--[a-z\d-]+)$/i;
const LOCAL_SUFFIX =
  /(?:^|\.)(?:localhost|local|localdomain|internal|lan|home|onion|home\.arpa)$/;

export function publicHttpsHost(url: string): string | null {
  if (url.length > 2000 || url !== url.trim()) return null;
  if (Array.from(url).some(char => char < ' ' || char.charCodeAt(0) === 127))
    return null;
  const match = HTTPS_URL.exec(url);
  if (!match) return null;
  const host = match[1].toLowerCase().replace(/\.$/, '');
  const labels = host.split('.');
  // Require a DNS name. This excludes IPv6, IPv4 and alternate numeric IPv4 spellings.
  if (
    host.length > 253 ||
    labels.length < 2 ||
    labels[0] === 'localhost' ||
    LOCAL_SUFFIX.test(host) ||
    !PUBLIC_SUFFIX.test(labels[labels.length - 1]) ||
    !labels.every(label => DNS_LABEL.test(label)) ||
    (match[2] !== undefined &&
      (Number(match[2]) < 1 || Number(match[2]) > 65535))
  )
    return null;
  return host;
}

function trimClosingPunctuation(candidate: string): string {
  let url = candidate.replace(/[.,!?;:]+$/, '');
  const brackets = [
    ['(', ')'],
    ['[', ']'],
    ['{', '}'],
  ] as const;
  for (const [open, close] of brackets) {
    let balance = 0;
    for (const char of url) {
      if (char === open) balance++;
      if (char === close) balance--;
    }
    while (balance < 0 && url.endsWith(close)) {
      url = url.slice(0, -1);
      balance++;
    }
  }
  return url;
}

export function findPreviewUrl(text: string): string | undefined {
  const candidates = text.matchAll(
    /(?:^|[^\w/])(?<url>https?:\/\/[^\s<>"'`“”‘’]+)/gi,
  );
  for (const match of candidates) {
    const url = trimClosingPunctuation(match.groups?.url ?? '');
    if (publicHttpsHost(url)) return url;
  }
  return undefined;
}
