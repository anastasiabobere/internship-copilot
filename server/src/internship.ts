import type { NormalizedJob } from './types.ts';

/**
 * Whole words that mark a likely internship in English, German, French or Latvian.
 * \p{L} means "any letter". We use it instead of \b, which breaks on letters like "ē".
 */
const INTERNSHIP_WORDS = new RegExp(
  '(?<!\\p{L})(' +
    [
      'interns?',
      'internships?',
      'trainees?',
      'traineeships?',
      'working students?',
      'werkstudent\\p{L}*',
      '\\p{L}*praktikum', // also "Pflichtpraktikum"
      'praktikant\\p{L}*', // German and Latvian
      'praks(e|es|ē|i)',
      'stagiaires?',
    ].join('|') +
    ')(?!\\p{L})',
  'iu',
);

/** French ads start with "Stage - ...". Elsewhere "stage" is an ordinary English word. */
const FRENCH_STAGE = /^stage\s*[-–:]/i;

/** A quick keyword check. In stage 2 the AI reads the ad and confirms it. */
export function isLikelyInternship(job: Pick<NormalizedJob, 'title' | 'jobTypes'>): boolean {
  return (
    FRENCH_STAGE.test(job.title) ||
    [job.title, ...job.jobTypes].some((text) => INTERNSHIP_WORDS.test(text))
  );
}
