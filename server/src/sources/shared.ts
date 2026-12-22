import { z } from 'zod';
import type { BoardCompany } from '../config/companies.ts';
import { errorMessage } from '../http.ts';
import type { FetchResult, NormalizedJob } from '../types.ts';

/** Only web links, so an ad can never give us a "javascript:" URL. */
export const webUrl = z.url({ protocol: /^https?$/ });

/** Validate jobs one by one, so a single malformed job does not lose the rest. */
export function normalizeEach<T>(
  items: unknown[],
  schema: z.ZodType<T>,
  label: string,
  toJob: (item: T) => NormalizedJob,
): FetchResult {
  const result: FetchResult = { jobs: [], errors: [] };
  let invalid = 0;
  for (const item of items) {
    const parsed = schema.safeParse(item);
    if (parsed.success) result.jobs.push(toJob(parsed.data));
    else invalid++;
  }
  if (invalid > 0) result.errors.push(`${label}: skipped ${invalid} job(s) in an unexpected format`);
  return result;
}

/** Fetch several company boards. `workers` is how many run at the same time. */
export async function fetchBoards(
  companies: BoardCompany[],
  workers: number,
  fetchBoard: (company: BoardCompany) => Promise<FetchResult>,
): Promise<FetchResult> {
  const total: FetchResult = { jobs: [], errors: [] };
  const queue = [...companies];
  const work = async () => {
    for (let company = queue.shift(); company; company = queue.shift()) {
      try {
        const result = await fetchBoard(company);
        total.jobs.push(...result.jobs);
        total.errors.push(...result.errors);
      } catch (error) {
        total.errors.push(`${company.name}: ${errorMessage(error)}`);
      }
    }
  };
  await Promise.all(Array.from({ length: workers }, work));
  return total;
}
