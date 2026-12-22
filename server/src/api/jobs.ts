import { DEFAULT_TIP, tips } from '../config/tips.ts';
import { db } from '../db.ts';
import type { Stage, User } from '../generated/prisma/client.ts';
import type { Hours } from '../hours.ts';
import { matchScore } from '../score.ts';
import { fitsSearch, traitsOf } from '../search.ts';
import { splitSkills } from '../skills.ts';

/** A job we have not seen for this long has probably closed. */
const MAX_AGE_DAYS = 14;

export interface JobView {
  id: number;
  title: string;
  company: string;
  location: string | null;
  places: string[];
  /** Empty if the ad does not say. */
  hours: Hours[];
  source: string;
  url: string;
  /** YYYY-MM-DD, or null if the ad gives no full date. */
  deadline: string | null;
  /** Why there is a score or not. */
  reading: 'scored' | 'no_skills' | 'waiting' | 'failed';
  score: number | null;
  have: string[];
  gaps: { name: string; tip: string }[];
  /** False for a tracked job that no longer fits the radar, for example because it closed. */
  onRadar: boolean;
  hidden: boolean;
  stage: Stage | null;
}

/** Every job this user can see on the radar or in the tracker, best match first. */
export async function jobsFor(user: User): Promise<JobView[]> {
  const seenAfter = new Date(Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000);
  const jobs = await db.job.findMany({
    where: {
      OR: [
        {
          lastSeenAt: { gte: seenAfter },
          // A paused scout brings nothing new.
          ...(user.pausedAt && { firstSeenAt: { lte: user.pausedAt } }),
        },
        { users: { some: { userId: user.id, stage: { not: null } } } },
      ],
    },
    // Only this user's own row, never anyone else's.
    include: { company: true, extraction: true, users: { where: { userId: user.id } } },
  });

  const views = jobs.map((job): JobView => {
    const { status, isInternship, deadline, location } = job.extraction;
    // Every required skill counts, also those outside our list.
    const skills = [...job.extraction.skills, ...job.extraction.otherSkills];
    const { have, missing } = splitSkills(user.skills, skills);
    const traits = traitsOf({ ...job, foundLocation: location });
    const mine = job.users[0];
    const isDone = status === 'done';
    return {
      id: job.id,
      title: job.title,
      company: job.company.name,
      location: job.location,
      places: traits.places,
      hours: traits.hours,
      source: job.source,
      url: job.url,
      deadline: deadline?.toISOString().slice(0, 10) ?? null,
      reading: isDone ? (skills.length > 0 ? 'scored' : 'no_skills') : status === 'failed' ? 'failed' : 'waiting',
      score: isDone ? matchScore(user.skills, skills) : null,
      have,
      gaps: missing.map((name) => ({ name, tip: tips[name] ?? DEFAULT_TIP })),
      onRadar: fitsSearch(user, traits) && isInternship !== false && job.lastSeenAt >= seenAfter,
      hidden: mine?.hidden ?? false,
      stage: mine?.stage ?? null,
    };
  });

  return views
    .filter((view) => view.onRadar || view.stage !== null)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.id - b.id);
}
