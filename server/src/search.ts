import type { User } from './generated/prisma/client.ts';
import { type Hours, hoursOf } from './hours.ts';
import { type PlaceInput, placesOf } from './places.ts';
import { rolesOf } from './roles.ts';

export type Search = Pick<User, 'roles' | 'hours' | 'places'>;

export interface JobTraits {
  roles: string[];
  hours: Hours[];
  places: string[];
}

export const traitsOf = (job: PlaceInput & { jobTypes: string[]; description: string }): JobTraits => ({
  roles: rolesOf(job.title),
  hours: hoursOf(job),
  places: placesOf(job),
});

const overlap = (wanted: string[], found: string[]) => wanted.some((item) => found.includes(item));

/**
 * Does a job fit what the user looks for? An empty choice means "anything".
 * If the ad does not state its hours or place, we keep the job and say so on the screen.
 */
export function fitsSearch(search: Search, job: JobTraits): boolean {
  const noCountry = job.places.includes('unclear') || job.places.every((place) => place === 'europe');
  return (
    (search.roles.length === 0 || overlap(search.roles, job.roles)) &&
    (search.hours.length === 0 || job.hours.length === 0 || overlap(search.hours, job.hours)) &&
    (search.places.length === 0 || overlap(search.places, job.places) || noCountry)
  );
}
