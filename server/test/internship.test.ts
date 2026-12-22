import { describe, expect, it } from 'vitest';
import { isLikelyInternship } from '../src/internship.ts';

const title = (text: string) => isLikelyInternship({ title: text, jobTypes: [] });

describe('isLikelyInternship', () => {
  it.each([
    'Software Engineer Intern - Berlin (2027)',
    'Summer Internships 2027',
    'Working Student, Prototyping (m/w/d)',
    'Werkstudent:in Marketing',
    'Pflichtpraktikum Marketing',
    'Praktikant:in (m/w/d) AI & Automation',
    'Programmētāja prakse Rīgā',
    'IT praktikants',
    'Stagiaire Data Analyst H/F',
    'Stage - Assistant.e Styliste H/F',
  ])('keeps "%s"', (text) => expect(title(text)).toBe(true));

  it.each([
    'Internal Auditor',
    'International Sales Manager',
    'Account Executive, Early-Stage Startups',
    'Stage Manager',
    'Senior Engineer',
  ])('leaves out "%s"', (text) => expect(title(text)).toBe(false));

  it('also reads the job type', () => {
    expect(isLikelyInternship({ title: 'Growth Marketing', jobTypes: ['Internship'] })).toBe(true);
    expect(isLikelyInternship({ title: 'Growth Marketing', jobTypes: ['Intern'] })).toBe(true);
    expect(isLikelyInternship({ title: 'Growth Marketing', jobTypes: ['FullTime'] })).toBe(false);
  });
});
