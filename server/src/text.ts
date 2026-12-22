import { convert } from 'html-to-text';

/** Turn an ad's HTML into plain text. Ads are untrusted, so we never keep their HTML. */
export function htmlToText(html: string): string {
  return cleanText(
    convert(html, {
      wordwrap: false,
      selectors: [
        { selector: 'a', options: { ignoreHref: true } },
        { selector: 'img', format: 'skip' },
      ],
    }),
  );
}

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
