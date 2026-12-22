import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { measure } from '../eval/metrics.ts';
import { skills } from '../src/config/skills.ts';

it('counts precision and recall over all ads', () => {
  const result = measure([
    { expected: ['Python', 'SQL'], found: ['Python', 'Git'] },
    { expected: [], found: [] },
    { expected: ['Java', 'C++'], found: ['Java'] },
  ]);
  expect(result).toMatchObject({ correct: 2, found: 3, expected: 4, recall: 0.5 });
  expect(result.precision).toBeCloseTo(2 / 3);
});

it('has no precision or recall when there is nothing to measure', () => {
  expect(measure([{ expected: [], found: [] }])).toMatchObject({ precision: null, recall: null });
});

it('labels use only names from the skill list', () => {
  const labels = JSON.parse(readFileSync(new URL('../eval/labels.json', import.meta.url), 'utf8'));
  const names = new Set(skills.map(({ name }) => name));
  expect(labels.ads).toHaveLength(15);
  for (const ad of labels.ads) for (const skill of ad.skills) expect(names).toContain(skill);
});
