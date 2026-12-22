import { groqFromEnv } from '../ai/groq.ts';
import { readPendingAds } from '../ai/read-pending.ts';
import { errorMessage } from '../http.ts';
import { runScout } from '../run-scout.ts';
import { sources } from '../sources/index.ts';
import type { SourceId } from '../types.ts';

export interface ScoutProgress {
  /** fetching: asking the job sources. reading: the AI reads new ads; matches can be shown already. */
  phase: 'idle' | 'fetching' | 'reading' | 'done' | 'failed';
  finishedAt: string | null;
  sources: {
    id: SourceId;
    name: string;
    state: 'waiting' | 'fetching' | 'saving' | 'done';
    internships: number;
    problems: number;
  }[];
  /** Null until the AI starts. `stopped` is true when the Groq limit was reached. */
  reading: { done: number; total: number; stopped: boolean } | null;
}

/** One scout serves everyone, so this limit is shared. It protects the job sources and Groq. */
const COOL_DOWN_MS = 15 * 60_000;

const fresh = (phase: ScoutProgress['phase']): ScoutProgress => ({
  phase,
  finishedAt: null,
  sources: sources.map(({ id, name }) => ({
    id,
    name,
    state: phase === 'fetching' ? 'fetching' : 'waiting',
    internships: 0,
    problems: 0,
  })),
  reading: null,
});

let progress = fresh('idle');
let currentWork = Promise.resolve();
export const scoutProgress = () => progress;

/** When the next manual check is possible, or null if it is possible now. */
export function checkAgainAt(): Date | null {
  if (progress.phase !== 'done' || progress.finishedAt === null) return null;
  const at = Date.parse(progress.finishedAt) + COOL_DOWN_MS;
  return at > Date.now() ? new Date(at) : null;
}

/** Start a scout in the background. Only one runs at a time. */
export function startScout(): ScoutProgress {
  const running = progress.phase === 'fetching' || progress.phase === 'reading';
  if (running || checkAgainAt()) return progress;

  progress = fresh('fetching');
  currentWork = work(progress);
  return progress;
}

/** Start a scout, or join the one that is running, and wait for the end. */
export async function scoutAndWait(): Promise<ScoutProgress> {
  const started = startScout();
  await currentWork;
  return started;
}

async function work(current: ScoutProgress): Promise<void> {
  try {
    const { status } = await runScout((id, state, summary) => {
      const source = current.sources.find((item) => item.id === id)!;
      source.state = state;
      if (summary) {
        source.internships = summary.internships;
        source.problems = summary.errors.length;
        for (const error of summary.errors) console.warn(`[${summary.source}] ${error}`);
      }
    });
    if (status === 'failed') throw new Error('No job source answered');

    const groq = groqFromEnv();
    if (groq) {
      current.phase = 'reading';
      await readPendingAds(groq.ask, groq.model, ({ read, failed, total }) => {
        current.reading = { done: read + failed, total, stopped: false };
      }).then(({ read, failed, total, stopped }) => {
        current.reading = { done: read + failed, total, stopped: stopped !== null };
        if (stopped) console.warn(stopped);
      });
    }
    current.phase = 'done';
  } catch (error) {
    // The details stay in the server log. The browser only learns that it failed.
    console.error(`Scout failed: ${errorMessage(error)}`);
    current.phase = 'failed';
  }
  current.finishedAt = new Date().toISOString();
}
