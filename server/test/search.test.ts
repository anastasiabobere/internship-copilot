import { describe, expect, it } from 'vitest';
import { roles } from '../src/config/roles.ts';
import { skills } from '../src/config/skills.ts';
import { hoursOf } from '../src/hours.ts';
import { rolesOf } from '../src/roles.ts';
import { fitsSearch, type JobTraits, type Search } from '../src/search.ts';

describe('rolesOf', () => {
  it.each([
    ['Software Engineer Intern', ['software']],
    ['Werkstudent Controlling (m/w/d)', ['finance']],
    ['Business Developer - Stage 6 mois', ['marketing', 'business']],
    ['Pflichtpraktikum im Bereich Grafikdesign', ['design']],
    ['Working Student - Talent Acquisition', ['hr']],
    ['Werkstudent Datenschutz & Compliance', ['business']],
    ['Werkstudent Projektentwicklung Photovoltaik', ['engineering', 'business']],
    ['Working Student - Finance & Operations', ['finance', 'business']],
    ['Mārketinga praktikants', ['marketing']],
    ['Maintenance Intern', ['other']], // "ai" inside a word is not AI
    ['Stage', ['other']],
  ])('%s: %j', (title, expected) => expect(rolesOf(title)).toEqual(expected));

  it('suggests only skills from our list', () => {
    const names = skills.map(({ name }) => name);
    for (const role of roles) expect(names).toEqual(expect.arrayContaining(role.suggested));
  });
});

describe('hoursOf', () => {
  const hours = (description: string, title = 'Intern', jobTypes: string[] = []) =>
    hoursOf({ title, jobTypes, description });
  it.each([
    ['This is a 12-week, full-time internship.', ['full']],
    ['Vollzeit oder Teilzeit möglich', ['part', 'full']],
    ['16–24 uur per week', ['part']],
    ['40 hours a week', ['full']],
    ['Every full-time employee gets lunch.', []],
    ['We prepare you for a full-time engineering career.', []],
    ['A team of 20 people', []],
    ['Join us!', []],
  ])('%s: %j', (text, expected) => expect(hours(text)).toEqual(expected));

  it('trusts the title and the source before the long text', () => {
    expect(hours('Our full-time staff help you.', 'Working Student Sales')).toEqual(['part']);
    expect(hours('Part-time is not possible.', 'Intern', ['FullTime'])).toEqual(['full']);
  });
});

describe('fitsSearch', () => {
  const anything: Search = { roles: [], hours: [], places: [] };
  const job: JobTraits = { roles: ['finance'], hours: ['part'], places: ['europe', 'germany'] };
  it.each<[string, Partial<Search>, Partial<JobTraits>, boolean]>([
    ['an empty search', {}, {}, true],
    ['the right role', { roles: ['finance', 'hr'] }, {}, true],
    ['another role', { roles: ['design'] }, {}, false],
    ['other hours', { hours: ['full'] }, {}, false],
    ['hours the ad does not state', { hours: ['full'] }, { hours: [] }, true],
    ['the right country', { places: ['germany'] }, {}, true],
    ['another country', { places: ['france'] }, {}, false],
    ['all of Europe', { places: ['europe'] }, {}, true],
    ['an unclear place', { places: ['france'] }, { places: ['unclear'] }, true],
    ['somewhere in Europe', { places: ['france'] }, { places: ['europe'] }, true],
    ['far away', { places: ['europe', 'remote'] }, { places: ['elsewhere'] }, false],
  ])('%s', (_, search, traits, expected) => {
    expect(fitsSearch({ ...anything, ...search }, { ...job, ...traits })).toBe(expected);
  });
});
