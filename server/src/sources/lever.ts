import { z } from 'zod';
import { type BoardCompany, companiesOn } from '../config/companies.ts';
import { getJson, sleep } from '../http.ts';
import { cleanText, htmlToText } from '../text.ts';
import type { FetchResult, SourceAdapter } from '../types.ts';
import { fetchBoards, normalizeEach, webUrl } from './shared.ts';

/** Our rule for Lever: at most one request per second. */
const REQUEST_DELAY_MS = 1100;

const jobSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  hostedUrl: webUrl,
  categories: z.object({
    commitment: z.string().nullish(),
    location: z.string().nullish(),
    allLocations: z.array(z.string()).nullish(),
  }),
  workplaceType: z.string().nullish(),
  descriptionPlain: z.string().nullish(),
  lists: z.array(z.object({ text: z.string(), content: z.string() })).nullish(),
  additionalPlain: z.string().nullish(),
  createdAt: z.number().nullish(),
});

type LeverJob = z.infer<typeof jobSchema>;

/** Lever keeps the requirements in `lists`, outside the main description. */
function fullDescription(job: LeverJob): string {
  const lists = (job.lists ?? []).map((list) => `${list.text}\n${htmlToText(list.content)}`);
  return cleanText(
    [job.descriptionPlain, ...lists, job.additionalPlain].filter(Boolean).join('\n\n'),
  );
}

function isRemote(workplaceType: string | null | undefined): boolean | null {
  if (!workplaceType || workplaceType === 'unspecified') return null;
  return workplaceType === 'remote';
}

export function normalizeLever(items: unknown[], company: BoardCompany): FetchResult {
  return normalizeEach(items, jobSchema, company.name, (job) => ({
    source: 'lever',
    externalId: job.id,
    url: job.hostedUrl,
    companyName: company.name,
    title: cleanText(job.text),
    location: job.categories.allLocations?.join('; ') || job.categories.location || null,
    remote: isRemote(job.workplaceType),
    jobTypes: job.categories.commitment ? [job.categories.commitment] : [],
    description: fullDescription(job),
    postedAt: job.createdAt ? new Date(job.createdAt) : null,
  }));
}

export const lever: SourceAdapter = {
  id: 'lever',
  name: 'Lever',
  commercialUse: 'unknown',
  isAggregator: false,
  fetchJobs: () =>
    fetchBoards(companiesOn('lever'), 1, async (company) => {
      const url = `https://api.lever.co/v0/postings/${company.boardToken}?mode=json`;
      try {
        return normalizeLever(z.array(z.unknown()).parse(await getJson(url)), company);
      } finally {
        await sleep(REQUEST_DELAY_MS);
      }
    }),
};
