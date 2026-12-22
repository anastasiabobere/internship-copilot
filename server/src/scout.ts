import { groqFromEnv } from './ai/groq.ts';
import { readAndReport } from './ai/read-pending.ts';
import { db } from './db.ts';
import { uniqueById } from './dedupe.ts';
import { errorMessage } from './http.ts';
import { isLikelyInternship } from './internship.ts';
import { type SaveCounts, saveConfiguredCompanies, saveJobs } from './save.ts';
import { sources } from './sources/index.ts';
import type { FetchResult, SourceAdapter } from './types.ts';

interface SourceSummary extends SaveCounts {
  source: string;
  fetched: number;
  internships: number;
  errors: string[];
}

/** One failing source must not stop the others, so a crash becomes an error in the summary. */
async function fetchSafely(source: SourceAdapter): Promise<FetchResult> {
  try {
    return await source.fetchJobs();
  } catch (error) {
    return { jobs: [], errors: [errorMessage(error)] };
  }
}

async function processSource(source: SourceAdapter, result: FetchResult): Promise<SourceSummary> {
  const internships = uniqueById(result.jobs).filter(isLikelyInternship);
  const summary: SourceSummary = {
    source: source.name,
    fetched: result.jobs.length,
    internships: internships.length,
    added: 0,
    updated: 0,
    duplicates: 0,
    errors: [...result.errors],
  };
  try {
    Object.assign(summary, await saveJobs(source, internships));
  } catch (error) {
    summary.errors.push(`Saving failed: ${errorMessage(error)}`);
  }
  return summary;
}

function runStatus(summaries: SourceSummary[]) {
  if (summaries.every((summary) => summary.errors.length === 0)) return 'success';
  return summaries.some((summary) => summary.fetched > 0) ? 'partial' : 'failed';
}

async function main() {
  const run = await db.scoutRun.create({ data: {} });
  try {
    await saveConfiguredCompanies();
    console.log(`Scouting ${sources.length} sources...`);

    // Fetch in parallel, then save one by one with aggregators last.
    const fetched = await Promise.all(
      sources.map(async (source) => ({ source, result: await fetchSafely(source) })),
    );
    fetched.sort((a, b) => Number(a.source.isAggregator) - Number(b.source.isAggregator));

    const summaries: SourceSummary[] = [];
    for (const { source, result } of fetched) summaries.push(await processSource(source, result));

    const status = runStatus(summaries);
    await db.scoutRun.update({
      where: { id: run.id },
      data: { status, finishedAt: new Date(), sources: summaries.map((summary) => ({ ...summary })) },
    });

    console.table(
      Object.fromEntries(
        summaries.map(({ source, errors, ...counts }) => [source, { ...counts, errors: errors.length }]),
      ),
    );
    for (const { source, errors } of summaries) {
      for (const error of errors) console.warn(`[${source}] ${error}`);
    }
    console.log(`Run ${run.id}: ${status}. Internships in the database: ${await db.job.count()}`);
    if (status === 'failed') process.exitCode = 1;
  } catch (error) {
    await db.scoutRun.update({
      where: { id: run.id },
      data: { status: 'failed', finishedAt: new Date() },
    });
    throw error;
  }
}

try {
  await main();
  await readAndReport(groqFromEnv());
} catch (error) {
  console.error(`Scout failed: ${errorMessage(error)}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
