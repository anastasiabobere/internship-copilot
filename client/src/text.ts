import type { Job, Scout, Stage } from './api.ts';

export const STAGES: { id: Stage; name: string; hint: string; next: string }[] = [
  { id: 'saved', name: 'Saved', hint: 'Save an internship from the radar and it lands here.', next: 'I applied' },
  { id: 'applied', name: 'Applied', hint: 'Move a card here once you have sent it.', next: 'Got interview' },
  { id: 'interview', name: 'Interview', hint: 'Nothing scheduled yet.', next: 'Got offer' },
  { id: 'offer', name: 'Offer', hint: 'This is where the good news goes.', next: '' },
];

const SOURCES: Record<Job['source'], string> = {
  arbeitnow: 'Arbeitnow',
  greenhouse: 'a company career page (Greenhouse)',
  lever: 'a company career page (Lever)',
  ashby: 'a company career page (Ashby)',
};

export const sourceText = (job: Job) => SOURCES[job.source];

export const placeText = (job: Job) =>
  job.places.includes('unclear')
    ? `${job.location ? `${job.location}, ` : ''}location unclear`
    : (job.location ?? 'Remote');

export const hoursText = ({ hours }: Job) =>
  hours.length === 2 ? 'Part-time or full-time' : hours[0] === 'part' ? 'Part-time' : hours[0] ? 'Full-time' : 'Hours not stated';

/** "2027-01-15" becomes "15 Jan 2027". */
export const dateText = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** What to say when a job has no score. */
export const noScoreText = (job: Job) =>
  ({ scored: '', no_skills: 'Skills not listed', waiting: 'Not read yet', failed: 'Could not be read' })[job.reading];

export const isBusy = (scout: Scout | null) => scout?.phase === 'fetching' || scout?.phase === 'reading';

/** The daily scout runs at 7:00 in Riga, wherever the user is. */
export function nextCheckText(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Riga', hour: '2-digit', hourCycle: 'h23' }).format(now),
  );
  return `Next check ${hour < 7 ? 'today' : 'tomorrow'} at 7:00`;
}

export const clock = (date: string) =>
  new Date(date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function scoutText(scout: Scout): string {
  if (scout.phase === 'fetching') return 'Checking job sources';
  if (scout.phase === 'reading' && scout.reading) {
    return `AI has read ${scout.reading.done} of ${scout.reading.total} new ads`;
  }
  if (scout.phase === 'failed') return 'The last check did not finish';
  if (!scout.lastCheck) return 'No check yet';
  const date = new Date(scout.lastCheck);
  const isToday = date.toDateString() === new Date().toDateString();
  const day = isToday ? 'today' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `Last check ${day} at ${clock(scout.lastCheck)}`;
}
