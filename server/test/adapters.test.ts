import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BoardCompany } from '../src/config/companies.ts';
import { textHash } from '../src/dedupe.ts';
import { normalizeArbeitnow } from '../src/sources/arbeitnow.ts';
import { normalizeAshby } from '../src/sources/ashby.ts';
import { normalizeGreenhouse } from '../src/sources/greenhouse.ts';
import { normalizeLever } from '../src/sources/lever.ts';

// Real API responses saved on 2026-12-22, cut down to two jobs with shorter descriptions.
const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

const board = (name: string, source: BoardCompany['source']): BoardCompany => ({
  name,
  source,
  boardToken: name.toLowerCase(),
});
const graphcore = board('Graphcore', 'greenhouse');
const pigment = board('Pigment', 'lever');
const sereact = board('Sereact', 'ashby');

const cases = [
  { name: 'Arbeitnow', items: fixture('arbeitnow').data, run: normalizeArbeitnow },
  {
    name: 'Greenhouse',
    items: fixture('greenhouse').jobs,
    run: (items: unknown[]) => normalizeGreenhouse(items, graphcore),
  },
  { name: 'Lever', items: fixture('lever'), run: (items: unknown[]) => normalizeLever(items, pigment) },
  { name: 'Ashby', items: fixture('ashby').jobs, run: (items: unknown[]) => normalizeAshby(items, sereact) },
];

describe.each(cases)('$name adapter', ({ items, run }) => {
  it('normalizes every job in the sample', () => {
    const { jobs, errors } = run(items);
    expect(errors).toEqual([]);
    expect(jobs).toHaveLength(2);
    for (const job of jobs) {
      expect(job.url).toMatch(/^https:\/\//);
      expect(job.description).not.toBe('');
      expect(job.description).not.toMatch(/<\/?(p|div|strong|li|h\d)\b|&lt;/);
      expect(job.postedAt?.getFullYear()).toBe(2026);
    }
  });

  it('skips a malformed job and keeps the rest', () => {
    const { jobs, errors } = run([{ unexpected: true }, null, ...items]);
    expect(jobs).toHaveLength(2);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('skipped 2 job(s)');
  });
});

describe('field mapping', () => {
  it('Arbeitnow: reads Unix seconds and the remote flag', () => {
    expect(normalizeArbeitnow(fixture('arbeitnow').data).jobs[0]).toMatchObject({
      source: 'arbeitnow',
      externalId: 'working-student-prototyping-munich-392455',
      companyName: 'Starforge',
      title: 'Working Student, Prototyping (m/w/d)',
      location: 'Munich (Garching)',
      remote: false,
      postedAt: new Date(1797943213 * 1000),
    });
  });

  it('Greenhouse: uses first_published and leaves remote unknown', () => {
    expect(normalizeGreenhouse(fixture('greenhouse').jobs, graphcore).jobs[0]).toMatchObject({
      source: 'greenhouse',
      externalId: '8894738002',
      companyName: 'Graphcore',
      title: 'AI Technology PhD Research Internship',
      location: 'Bristol, UK; Cambridge, UK; London, UK',
      remote: null,
      postedAt: new Date('2026-10-20T05:43:41-04:00'),
    });
  });

  it('Lever: adds the requirement lists to the description', () => {
    const [job] = normalizeLever(fixture('lever'), pigment).jobs;
    expect(job).toMatchObject({
      externalId: 'd025a757-a3df-4ef7-8344-bcd0de83933f',
      location: 'Paris',
      remote: false,
      jobTypes: ['Internship'],
    });
    expect(job?.description).toContain('Who you are');
    expect(job?.description).toContain('French native');
  });

  it('Ashby: joins all locations and leaves out unlisted jobs', () => {
    const [first, second] = fixture('ashby').jobs;
    const { jobs, errors } = normalizeAshby(
      [{ ...first, secondaryLocations: [{ location: 'Riga' }] }, { ...second, isListed: false }],
      sereact,
    );
    expect(errors).toEqual([]);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.location).toBe('Stuttgart Schockenriedstr. 17; Riga');
  });

  it('rejects links that are not web addresses', () => {
    const [job] = fixture('arbeitnow').data;
    expect(normalizeArbeitnow([{ ...job, url: 'javascript:alert(1)' }]).jobs).toEqual([]);
  });
});

describe('the footer that Arbeitnow adds', () => {
  const [job] = fixture('arbeitnow').data;
  const read = (footer: string, location = 'Gilching') =>
    normalizeArbeitnow([{ ...job, location, description: `<p>Find people who like tea.</p><p>${footer}</p>` }]).jobs[0]!;
  const german = read('Find <a href="x">Jobs in Germany</a> on Arbeitnow');

  it('does not make the same ad look new', () => {
    const later = read('Find more <a href="x">English Speaking Jobs in Germany</a> on <a href="y">Arbeitnow</a>');
    expect(german.description).toBe('Find people who like tea.');
    expect(textHash(later)).toBe(textHash(german));
  });

  it('tells us the country', () => {
    expect(german.location).toBe('Gilching, Germany');
    expect(read('Find Jobs in Germany on Arbeitnow', 'Berlin, Germany').location).toBe('Berlin, Germany');
    expect(read('').location).toBe('Gilching');
  });
});
