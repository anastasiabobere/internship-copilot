import { db } from '../db.ts';
import { placesOf } from '../places.ts';
import { extractFacts } from './extract.ts';
import { type AskModel, GroqUnavailableError } from './groq.ts';

export interface ReadSummary {
  total: number;
  read: number;
  failed: number;
  /** Why reading stopped early, if it did. */
  stopped: string | null;
}

/** Called after each ad. `skills` is null if the ad could not be read. */
export type OnAd = (summary: ReadSummary, title: string, skills: string[] | null) => void;

/** Riga, remote and Europe first, then newest first. The daily limit should go to useful ads. */
async function findPendingAds() {
  const jobs = await db.job.findMany({
    where: { extraction: { status: 'pending' } },
    orderBy: [{ postedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
  });
  const ads = [...new Map(jobs.map((job) => [job.textHash, job])).values()];
  const isFar = (job: (typeof ads)[number]) => Number(placesOf(job).includes('elsewhere'));
  return ads.sort((a, b) => isFar(a) - isFar(b));
}

/** Read every ad text the AI has not seen yet. Safe to stop and run again. */
export async function readPendingAds(
  ask: AskModel,
  model: string,
  onAd: OnAd = () => {},
): Promise<ReadSummary> {
  const ads = await findPendingAds();
  const summary: ReadSummary = { total: ads.length, read: 0, failed: 0, stopped: null };
  onAd(summary, '', null);

  for (const ad of ads) {
    // Another run may have read this ad while we were waiting for Groq.
    const row = await db.extraction.findUnique({ where: { textHash: ad.textHash } });
    if (row?.status !== 'pending') {
      summary.total--;
      continue;
    }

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
    if (result.ok) summary.read++;
    else summary.failed++;
    onAd(summary, ad.title, facts?.skills ?? null);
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
  const summary = await readPendingAds(groq.ask, groq.model, ({ read, failed, total }, title, skills) => {
    if (title) console.log(`  ${read + failed}/${total} ${title}: ${skills?.join(', ') || (skills ? 'no listed skills' : 'failed')}`);
  });
  const { total, read, failed, stopped } = summary;
  console.log(`AI: ${read} read, ${failed} failed, ${total - read - failed} waiting.`);
  if (stopped) console.warn(`${stopped}. Run "npm run extract" later to continue.`);
}
