import { describe, expect, it } from 'vitest';
import { companyKey, fingerprint, uniqueById } from '../src/dedupe.ts';
import type { NormalizedJob } from '../src/types.ts';

const job: NormalizedJob = {
  source: 'greenhouse',
  externalId: '1',
  url: 'https://example.com/1',
  companyName: 'Isar Aerospace',
  title: 'Software Intern (m/f/d)',
  location: 'München, Germany',
  remote: null,
  jobTypes: [],
  description: '',
  postedAt: null,
};

describe('fingerprint', () => {
  it('matches the same ad written slightly differently', () => {
    const copy = { companyName: 'Isar Aerospace SE', title: 'Software Intern (M/F/D)', location: 'München' };
    expect(fingerprint(copy)).toBe(fingerprint(job));
  });

  it.each([{ title: 'Hardware Intern' }, { location: 'Berlin' }, { companyName: 'Other' }])(
    'differs for %o',
    (change) => expect(fingerprint({ ...job, ...change })).not.toBe(fingerprint(job)),
  );
});

it('companyKey is never empty', () => {
  expect(companyKey('SE')).toBe('se');
  expect(companyKey('★')).toBe('★');
});

it('uniqueById keeps one job per source and ID', () => {
  const other: NormalizedJob = { ...job, source: 'lever' };
  expect(uniqueById([job, { ...job }, other])).toHaveLength(2);
});
