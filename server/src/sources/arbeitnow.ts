import { z } from 'zod';
import { errorMessage, getJson, sleep } from '../http.ts';
import { cleanText, htmlToText } from '../text.ts';
import type { FetchResult, SourceAdapter } from '../types.ts';
import { normalizeEach, webUrl } from './shared.ts';

const API_URL = 'https://www.arbeitnow.com/api/job-board-api';
/** Newest ads come first, 300 per page. The API refuses requests if we read too many pages. */
const MAX_PAGES = 5;
const PAGE_DELAY_MS = 1000;

const pageSchema = z.object({
  data: z.array(z.unknown()),
  links: z.object({ next: z.string().nullable() }),
});

const jobSchema = z.object({
  slug: z.string().min(1),
  company_name: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  remote: z.boolean(),
  url: webUrl,
  job_types: z.array(z.string()),
  location: z.string(),
  created_at: z.number(),
});

/**
 * Arbeitnow ends each ad with a link such as "Find more English Speaking Jobs in Germany on
 * Arbeitnow". Its words change from day to day, so without this the ad would look new each time
 * and the AI would read it again.
 */
const FOOTER = /\n+Find [^\n]*Jobs(?: in ([^\n]+?))? on Arbeitnow\s*$/i;

/** Splits an ad into its own text and the country from the footer. */
export function splitFooter(text: string): { description: string; country: string | null } {
  const country = text.match(FOOTER)?.[1] ?? null;
  return { description: text.replace(FOOTER, '').trimEnd(), country };
}

/** "Gilching" says little, "Gilching, Germany" is clear. */
const withCountry = (city: string, country: string | null) =>
  !country || city.toLowerCase().includes(country.toLowerCase()) ? city : [city, country].filter(Boolean).join(', ');

export function normalizeArbeitnow(items: unknown[]): FetchResult {
  return normalizeEach(items, jobSchema, 'Arbeitnow', (job) => {
    const { description, country } = splitFooter(htmlToText(job.description));
    return {
      source: 'arbeitnow',
      externalId: job.slug,
      url: job.url,
      companyName: cleanText(job.company_name),
      title: cleanText(job.title),
      location: withCountry(cleanText(job.location), country) || null,
      remote: job.remote,
      jobTypes: job.job_types,
      description,
      postedAt: new Date(job.created_at * 1000),
    };
  });
}

export const arbeitnow: SourceAdapter = {
  id: 'arbeitnow',
  name: 'Arbeitnow',
  commercialUse: 'unknown',
  isAggregator: true,
  async fetchJobs() {
    const total: FetchResult = { jobs: [], errors: [] };
    for (let page = 1; page <= MAX_PAGES; page++) {
      try {
        const { data, links } = pageSchema.parse(await getJson(`${API_URL}?page=${page}`));
        const result = normalizeArbeitnow(data);
        total.jobs.push(...result.jobs);
        total.errors.push(...result.errors);
        if (!links.next) break;
      } catch (error) {
        // Keep the pages we already have.
        total.errors.push(`Page ${page}: ${errorMessage(error)}`);
        break;
      }
      if (page < MAX_PAGES) await sleep(PAGE_DELAY_MS);
    }
    return total;
  },
};
