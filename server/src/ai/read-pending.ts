import { db } from '../db.ts';
import { fitsSearch, type Search, traitsOf } from '../search.ts';
import { EXTRACTION_VERSION, extractFacts } from './extract.ts';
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

/** Used while nobody has set up a search yet. */
const DEFAULT_SEARCH: Search = { roles: [], hours: [], places: ['remote', 'europe'] };

/**
 * The daily limit should go to useful ads: first those that fit a user's search, then new ads
 * before ones that only need a second reading, then newest first.
 */
async function findPendingAds() {
  const jobs = await db.job.findMany({
    where: { extraction: { version: { lt: EXTRACTION_VERSION } } },
    include: { extraction: true },
    orderBy: [{ postedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
  });
  const ads = [...new Map(jobs.map((job) => [job.textHash, job])).values()];
  const users = await db.user.findMany({
    where: { pausedAt: null, skills: { isEmpty: false } },
    select: { roles: true, hours: true, places: true },
  });
  const searches = users.length > 0 ? users : [DEFAULT_SEARCH];
  const rank = new Map(
    ads.map((ad) => {
      const traits = traitsOf(ad);
      const isWanted = searches.some((search) => fitsSearch(search, traits));
      return [ad.id, (isWanted ? 0 : 2) + (ad.extraction.status === 'pending' ? 0 : 1)];
    }),
  );
  return ads.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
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
    if (!row || row.version >= EXTRACTION_VERSION) {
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
        version: EXTRACTION_VERSION,
        // If a second reading fails, the older result is still better than nothing.
        ...(facts || row.status !== 'done'
          ? {
              status: result.ok ? 'done' : 'failed',
              error: result.ok ? null : result.error,
              ...facts,
              deadline: facts?.deadline ? new Date(facts.deadline) : null,
              model,
              readAt: new Date(),
            }
          : {}),
      },
    });
    if (result.ok) summary.read++;
    else summary.failed++;
    onAd(summary, ad.title, facts && [...facts.skills, ...facts.otherSkills]);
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
