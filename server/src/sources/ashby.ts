import { z } from 'zod';
import { type BoardCompany, companiesOn } from '../config/companies.ts';
import { getJson } from '../http.ts';
import { cleanText } from '../text.ts';
import type { FetchResult, SourceAdapter } from '../types.ts';
import { fetchBoards, normalizeEach, webUrl } from './shared.ts';

const boardSchema = z.object({ jobs: z.array(z.unknown()) });

const jobSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  jobUrl: webUrl,
  location: z.string().nullish(),
  secondaryLocations: z.array(z.object({ location: z.string() })).nullish(),
  employmentType: z.string().nullish(),
  isListed: z.boolean(),
  isRemote: z.boolean().nullish(),
  descriptionPlain: z.string().nullish(),
  publishedAt: z.iso.datetime({ offset: true }).nullish(),
});

export function normalizeAshby(items: unknown[], company: BoardCompany): FetchResult {
  // An unlisted job is meant to be reachable by direct link only, so we leave it out.
  const listed = items.filter((item) => (item as { isListed?: unknown } | null)?.isListed !== false);
  return normalizeEach(listed, jobSchema, company.name, (job) => ({
    source: 'ashby',
    externalId: job.id,
    url: job.jobUrl,
    companyName: company.name,
    title: cleanText(job.title),
    location:
      [job.location, ...(job.secondaryLocations ?? []).map((place) => place.location)]
        .filter(Boolean)
        .join('; ') || null,
    remote: job.isRemote ?? null,
    jobTypes: job.employmentType ? [job.employmentType] : [],
    description: cleanText(job.descriptionPlain ?? ''),
    postedAt: job.publishedAt ? new Date(job.publishedAt) : null,
  }));
}

export const ashby: SourceAdapter = {
  id: 'ashby',
  name: 'Ashby',
  commercialUse: 'unknown',
  isAggregator: false,
  fetchJobs: () =>
    fetchBoards(companiesOn('ashby'), 4, async (company) => {
      const url = `https://api.ashbyhq.com/posting-api/job-board/${company.boardToken}`;
      return normalizeAshby(boardSchema.parse(await getJson(url)).jobs, company);
    }),
};
