import { expect, it } from 'vitest';
import { htmlToText } from '../src/text.ts';

it('turns HTML into plain text', () => {
  expect(htmlToText('<p>R&amp;D <strong>intern</strong></p><script>alert(1)</script>')).toBe('R&D intern');
});

it('also cleans an ad whose HTML was escaped twice', () => {
  expect(htmlToText('&lt;p&gt;R&amp;amp;D &lt;strong&gt;intern&lt;/strong&gt;&lt;/p&gt;')).toBe('R&D intern');
});

it('keeps "<" in ordinary text', () => {
  expect(htmlToText('<p>Salary &lt; 3000 &gt; 2000</p>')).toBe('Salary < 3000 > 2000');
});
