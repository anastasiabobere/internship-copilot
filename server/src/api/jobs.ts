import { tips } from '../config/tips.ts';
import { db } from '../db.ts';
import type { Stage, User } from '../generated/prisma/client.ts';
import { type Place, placesOf } from '../places.ts';
import { matchScore } from '../score.ts';

/** A job we have not seen for this long has probably closed. */
const MAX_AGE_DAYS = 14;

export interface JobView {
  id: number;
  title: string;
  company: string;
  location: string | null;
  places: Place[];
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
    const { status, isInternship, skills, deadline, location } = job.extraction;
    const places = placesOf({ ...job, foundLocation: location });
    const mine = job.users[0];
    const isDone = status === 'done';
    const fitsPlaces =
      user.places.length === 0 ||
      places.includes('unclear') ||
      user.places.some((place) => places.includes(place));
    return {
      id: job.id,
      title: job.title,
      company: job.company.name,
      location: job.location,
      places,
      source: job.source,
      url: job.url,
      deadline: deadline?.toISOString().slice(0, 10) ?? null,
      reading: isDone ? (skills.length > 0 ? 'scored' : 'no_skills') : status === 'failed' ? 'failed' : 'waiting',
      score: isDone ? matchScore(user.skills, skills) : null,
      have: skills.filter((skill) => user.skills.includes(skill)),
      gaps: skills
        .filter((skill) => !user.skills.includes(skill))
        .map((name) => ({ name, tip: tips[name] ?? '' })),
      onRadar: fitsPlaces && isInternship !== false && job.lastSeenAt >= seenAfter,
      hidden: mine?.hidden ?? false,
      stage: mine?.stage ?? null,
    };
  });

  return views
    .filter((view) => view.onRadar || view.stage !== null)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.id - b.id);
}
