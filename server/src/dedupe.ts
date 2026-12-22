import type { NormalizedJob } from './types.ts';

const LEGAL_FORMS = /\b(gmbh|ag|se|inc|ltd|llc|sia|sas|bv|oy)\b/g;

/** Lower case, no accents, punctuation becomes one space. */
const simplify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** "Isar Aerospace SE" and "Isar Aerospace" get the same key. */
export function companyKey(name: string): string {
  const simple = simplify(name);
  return simple.replace(LEGAL_FORMS, '').replace(/\s+/g, ' ').trim() || simple || name;
}

/** The same ad in two sources gets the same fingerprint. "Berlin, Germany" counts as "Berlin". */
export function fingerprint(job: Pick<NormalizedJob, 'companyName' | 'title' | 'location'>): string {
  const city = (job.location ?? '').split(/[,;(]/)[0] ?? '';
  return [companyKey(job.companyName), simplify(job.title), simplify(city)].join('|');
}

/** Drop repeats inside one source, for example when Arbeitnow's pages shift as we read them. */
export function uniqueById(jobs: NormalizedJob[]): NormalizedJob[] {
  return [...new Map(jobs.map((job) => [`${job.source}:${job.externalId}`, job])).values()];
}
