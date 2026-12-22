import { db } from './db.ts';
import { uniqueById } from './dedupe.ts';
import { errorMessage } from './http.ts';
import { isLikelyInternship } from './internship.ts';
import { type SaveCounts, saveConfiguredCompanies, saveJobs } from './save.ts';
import { sources } from './sources/index.ts';
import type { FetchResult, SourceAdapter, SourceId } from './types.ts';

export interface SourceSummary extends SaveCounts {
  source: string;
  fetched: number;
  internships: number;
  errors: string[];
}

export interface ScoutResult {
  runId: number;
  status: 'success' | 'partial' | 'failed';
  summaries: SourceSummary[];
}

/** Called when a source has been fetched, and again when its jobs are saved. */
export type OnSource = (id: SourceId, state: 'saving' | 'done', summary?: SourceSummary) => void;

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

function runStatus(summaries: SourceSummary[]): ScoutResult['status'] {
  if (summaries.every((summary) => summary.errors.length === 0)) return 'success';
  return summaries.some((summary) => summary.fetched > 0) ? 'partial' : 'failed';
}

/** Fetch every source, save the internships and record the run. Used by the command and the API. */
export async function runScout(onSource: OnSource = () => {}): Promise<ScoutResult> {
  const run = await db.scoutRun.create({ data: {} });
  try {
    await saveConfiguredCompanies();

    // Fetch in parallel, then save one by one with aggregators last.
    const fetched = await Promise.all(
      sources.map(async (source) => {
        const result = await fetchSafely(source);
        onSource(source.id, 'saving');
        return { source, result };
      }),
    );
    fetched.sort((a, b) => Number(a.source.isAggregator) - Number(b.source.isAggregator));

    const summaries: SourceSummary[] = [];
    for (const { source, result } of fetched) {
      const summary = await processSource(source, result);
      summaries.push(summary);
      onSource(source.id, 'done', summary);
    }

    const status = runStatus(summaries);
    await db.scoutRun.update({
      where: { id: run.id },
      data: { status, finishedAt: new Date(), sources: summaries.map((summary) => ({ ...summary })) },
    });
    return { runId: run.id, status, summaries };
  } catch (error) {
    await db.scoutRun.update({
      where: { id: run.id },
      data: { status: 'failed', finishedAt: new Date() },
    });
    throw error;
  }
}
