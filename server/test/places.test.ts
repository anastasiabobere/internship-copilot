import { describe, expect, it } from 'vitest';
import { type PlaceInput, placesOf } from '../src/places.ts';

const job = (changes: Partial<PlaceInput>): PlaceInput => ({
  source: 'greenhouse',
  title: 'Intern',
  location: null,
  remote: null,
  ...changes,
});

describe('placesOf', () => {
  it.each([
    ['Riga, Latvia', ['riga', 'europe', 'latvia']],
    ['Rīga', ['riga', 'europe', 'latvia']],
    ['Latvia', ['riga', 'europe', 'latvia']],
    ['Daugavpils, Latvia', ['europe', 'latvia']],
    ['Gilching, Germany', ['europe', 'germany']],
    ['Baltics', ['europe', 'latvia', 'lithuania', 'estonia']],
    ['München', ['europe', 'germany']],
    ['Île-de-France, Paris', ['europe', 'france']],
    ['PL-Warsaw-Lixa C', ['europe', 'poland']],
    ['Munich; New York', ['europe', 'germany']],
    ['Remote - Europe', ['remote', 'europe']],
    ['Homeoffice', ['remote']],
    ['New York, NY', ['elsewhere']],
    ['US-CA-Menlo Park', ['elsewhere']],
    ['Washington, D.C.', ['elsewhere']],
    ['Seoul, South Korea', ['elsewhere']],
    ['Remote, United States', ['elsewhere']],
    ['In-Office', ['unclear']],
  ])('%s: %j', (location, places) => expect(placesOf(job({ location }))).toEqual(places));

  it('does not read "IT-Support" as Italy', () => {
    expect(placesOf(job({ title: 'IT-Support Intern' }))).toEqual(['unclear']);
  });

  it('looks at the title, then at what the AI found, when the location says nothing', () => {
    expect(placesOf(job({ location: 'In-Office', title: 'Intern - Lisbon, PT' }))).toEqual(['europe', 'portugal']);
    expect(placesOf(job({ location: 'Hybrid', foundLocation: 'Rīgā' }))).toEqual(['riga', 'europe', 'latvia']);
    expect(placesOf(job({ location: 'Hybrid', foundLocation: 'Our office' }))).toEqual(['unclear']);
  });

  it('uses the remote flag, but not for jobs far away', () => {
    expect(placesOf(job({ location: 'Berlin', remote: true }))).toEqual(['europe', 'germany', 'remote']);
    expect(placesOf(job({ location: 'Austin, TX', remote: true }))).toEqual(['elsewhere']);
  });

  it('counts unknown towns on Arbeitnow as Europe', () => {
    expect(placesOf(job({ source: 'arbeitnow', location: 'Gilching' }))).toEqual(['europe']);
  });
});
