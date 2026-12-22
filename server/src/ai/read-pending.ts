import { db } from '../db.ts';
import { type AskModel, GroqUnavailableError } from './groq.ts';
import { extractFacts } from './extract.ts';

export interface ReadSummary {
  read: number;
  failed: number;
  waiting: number;
  /** Why reading stopped early, if it did. */
  stopped: string | null;
}

/** Read every ad text the AI has not seen yet, newest first. Safe to stop and run again. */
export async function readPendingAds(ask: AskModel, model: string): Promise<ReadSummary> {
  const jobs = await db.job.findMany({
    where: { extraction: { status: 'pending' } },
    orderBy: [{ postedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
    select: { textHash: true, title: true, description: true },
  });
  const ads = [...new Map(jobs.map((job) => [job.textHash, job])).values()];
  const summary: ReadSummary = { read: 0, failed: 0, waiting: ads.length, stopped: null };

  for (const ad of ads) {
    let result;
    try {
      result = await extractFacts(ad, ask);
    } catch (error) {
      if (!(error instanceof GroqUnavailableError)) throw error;
      summary.stopped = error.message; // Everything read so far is already saved.
      break;
    }

    const facts = result.ok ? result.facts : null;
    await db.extraction.update({
      where: { textHash: ad.textHash },
      data: {
        status: result.ok ? 'done' : 'failed',
        error: result.ok ? null : result.error,
        ...facts,
        deadline: facts?.deadline ? new Date(facts.deadline) : null,
        model,
        readAt: new Date(),
      },
    });
    summary.waiting--;
    if (result.ok) summary.read++;
    else summary.failed++;
    console.log(`  ${summary.read + summary.failed}/${ads.length} ${ad.title}: ${facts ? facts.skills.join(', ') || 'no listed skills' : 'failed'}`);
  }
  return summary;
}

/** Read waiting ads if Groq is set up, and print what happened. */
export async function readAndReport(groq: { ask: AskModel; model: string } | null): Promise<void> {
  if (!groq) {
    console.log('AI reading skipped: set GROQ_API_KEY and GROQ_MODEL in server/.env.');
    return;
  }
  console.log(`Reading new ads with ${groq.model}...`);
  const { read, failed, waiting, stopped } = await readPendingAds(groq.ask, groq.model);
  console.log(`AI: ${read} read, ${failed} failed, ${waiting} waiting.`);
  if (stopped) console.warn(`${stopped}. Run "npm run extract" later to continue.`);
}
