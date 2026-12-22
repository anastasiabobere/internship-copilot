import { z } from 'zod';
import { type BoardCompany, companiesOn } from '../config/companies.ts';
import { getJson } from '../http.ts';
import { cleanText, htmlToText, unescapeHtml } from '../text.ts';
import type { FetchResult, SourceAdapter } from '../types.ts';
import { fetchBoards, normalizeEach, webUrl } from './shared.ts';

const boardSchema = z.object({ jobs: z.array(z.unknown()) });

const jobSchema = z.object({
  id: z.number(),
  absolute_url: webUrl,
  title: z.string().min(1),
  location: z.object({ name: z.string().nullable() }).nullish(),
  content: z.string(),
  first_published: z.iso.datetime({ offset: true }).nullish(),
});

export function normalizeGreenhouse(items: unknown[], company: BoardCompany): FetchResult {
  return normalizeEach(items, jobSchema, company.name, (job) => ({
    source: 'greenhouse',
    externalId: String(job.id),
    url: job.absolute_url,
    companyName: company.name,
    title: cleanText(job.title),
    location: job.location?.name?.trim() || null,
    remote: null, // Greenhouse has no remote field.
    jobTypes: [],
    description: htmlToText(unescapeHtml(job.content)),
    postedAt: job.first_published ? new Date(job.first_published) : null,
  }));
}

export const greenhouse: SourceAdapter = {
  id: 'greenhouse',
  name: 'Greenhouse',
  commercialUse: 'unknown',
  isAggregator: false,
  fetchJobs: () =>
    fetchBoards(companiesOn('greenhouse'), 4, async (company) => {
      const url = `https://boards-api.greenhouse.io/v1/boards/${company.boardToken}/jobs?content=true`;
      return normalizeGreenhouse(boardSchema.parse(await getJson(url)).jobs, company);
    }),
};
