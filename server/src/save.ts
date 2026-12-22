import { companies } from './config/companies.ts';
import { db } from './db.ts';
import { companyKey, fingerprint, textHash } from './dedupe.ts';
import type { NormalizedJob, SourceAdapter } from './types.ts';

export interface SaveCounts {
  added: number;
  updated: number;
  /** Already saved from another source. */
  duplicates: number;
}

/** Keep the Company table in step with the config file. */
export async function saveConfiguredCompanies(): Promise<void> {
  for (const { name, source, boardToken } of companies) {
    const nameKey = companyKey(name);
    await db.company.upsert({
      where: { nameKey },
      create: { name, nameKey, source, boardToken },
      update: { name, source, boardToken },
    });
  }
}

/**
 * Save jobs from one source. Call this for company boards first and aggregators last,
 * so the company's own ad is the one we keep.
 */
export async function saveJobs(source: SourceAdapter, jobs: NormalizedJob[]): Promise<SaveCounts> {
  const counts: SaveCounts = { added: 0, updated: 0, duplicates: 0 };

  for (const { companyName, ...job } of jobs) {
    const print = fingerprint({ companyName, ...job });
    const key = { source: job.source, externalId: job.externalId };

    let existing = await db.job.findUnique({ where: { source_externalId: key } });

    if (source.isAggregator) {
      const original = await db.job.findFirst({
        where: { fingerprint: print, source: { not: source.id } },
      });
      if (original) {
        counts.duplicates++;
        continue;
      }
    } else if (!existing) {
      // We may have found this ad through Arbeitnow earlier. Turn that row into the original.
      existing = await db.job.findFirst({ where: { fingerprint: print, source: 'arbeitnow' } });
    }

    const nameKey = companyKey(companyName);
    const company = await db.company.upsert({
      where: { nameKey },
      create: { name: companyName, nameKey },
      update: {},
    });

    // A new or changed text gets a pending row, which the AI reads later.
    const hash = textHash(job);
    await db.extraction.upsert({ where: { textHash: hash }, create: { textHash: hash }, update: {} });

    const data = {
      ...job,
      fingerprint: print,
      companyId: company.id,
      textHash: hash,
      lastSeenAt: new Date(),
    };
    if (existing) {
      await db.job.update({ where: { id: existing.id }, data });
      counts.updated++;
    } else {
      await db.job.create({ data });
      counts.added++;
    }
  }
  return counts;
}
