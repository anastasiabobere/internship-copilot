import type { Job } from '../api.ts';
import { hoursText, noScoreText, placeText } from '../text.ts';

interface Props {
  greeting: string;
  jobs: Job[];
  selectedId: number | undefined;
  hiddenCount: number;
  onPick: (id: number) => void;
  onUnhide: () => void;
  onEdit: () => void;
}

const scoreClass = (score: number) => (score >= 75 ? 'strong' : score >= 50 ? 'good' : 'low');

const GROUPS: { reading: Job['reading']; note: string }[] = [
  { reading: 'no_skills', note: 'These ads name no required skills.' },
  { reading: 'waiting', note: 'The AI reads these next.' },
  { reading: 'failed', note: 'Open the ad to see what it asks for.' },
];

export function JobList({ greeting, jobs, selectedId, hiddenCount, onPick, onUnhide, onEdit }: Props) {
  const row = (job: Job) => (
    <li key={job.id}>
      <button className="job" aria-pressed={job.id === selectedId} onClick={() => onPick(job.id)}>
        <span className={`job-score ${job.score === null ? 'low' : scoreClass(job.score)}`}>
          {job.score ?? <span aria-hidden="true">–</span>}
          <span className="sr-only">{job.score === null ? noScoreText(job) : ' percent match'}. </span>
        </span>
        <span className="job-text">
          <span className="job-title">{job.title}</span>
          <span className="job-place">{job.company}, {placeText(job)}</span>
          <span className="job-place">{hoursText(job)}</span>
        </span>
      </button>
    </li>
  );
  const scored = jobs.filter((job) => job.reading === 'scored');
  return (
    <section className="list" aria-label="Internships found">
      <h1>{greeting}</h1>
      <button className="link" onClick={onEdit}>Edit your search</button>
      <div className="list-scroll">
        {scored.length > 0 && <ul>{scored.map(row)}</ul>}
        {GROUPS.map(({ reading, note }) => {
          const group = jobs.filter((job) => job.reading === reading);
          if (!group[0]) return null;
          return (
            <div key={reading}>
              <h2>{noScoreText(group[0])} ({group.length})</h2>
              <p>{note}</p>
              <ul>{group.map(row)}</ul>
            </div>
          );
        })}
      </div>
      {hiddenCount > 0 && <button className="link" onClick={onUnhide}>Bring back {hiddenCount} hidden</button>}
    </section>
  );
}
