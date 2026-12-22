import { convert } from 'html-to-text';

/** Turn an ad's HTML into plain text. Ads are untrusted, so we never keep their HTML. */
export function htmlToText(html: string): string {
  const text = convertHtml(html);
  // Some ads arrive with their HTML escaped twice, so the first pass only reveals the tags.
  return cleanText(CLOSING_TAG.test(text) ? convertHtml(text) : text);
}

const CLOSING_TAG = /<\/(p|div|span|strong|em|ul|ol|li|h[1-6])>/i;

const convertHtml = (html: string) =>
  convert(html, {
    wordwrap: false,
    selectors: [
      { selector: 'a', options: { ignoreHref: true } },
      { selector: 'img', format: 'skip' },
    ],
  });

/** Greenhouse sends HTML with its tags escaped (&lt;p&gt;). "&amp;" must go last. */
export function unescapeHtml(text: string): string {
  return text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');
}

/** PostgreSQL text cannot hold NUL characters. */
export function cleanText(text: string): string {
  return text.replaceAll('\u0000', '').replace(/\n{3,}/g, '\n\n').trim();
}
