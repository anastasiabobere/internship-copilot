import type { Job, Scout } from '../api.ts';
import { layoutRadar, MAX_ON_RADAR } from '../radar.ts';

interface Props {
  scout: Scout | null;
  jobs: Job[];
  onRetry: () => void;
  onContinue: () => void;
}

interface Row {
  name: string;
  note: string;
  status: string;
  done: boolean;
}

function sourceRow(name: string, note: string, sources: Scout['sources']): Row {
  const done = sources.length > 0 && sources.every((source) => source.state === 'done');
  const found = sources.reduce((sum, source) => sum + source.internships, 0);
  const problems = sources.reduce((sum, source) => sum + source.problems, 0);
  const status = done
    ? `${found} found`
    : sources.some((source) => source.state === 'fetching')
      ? 'Asking'
      : 'Saving';
  return { name, note: done && problems ? `${note}. ${problems} did not answer fully` : note, status, done };
}

function readingRow(scout: Scout): Row {
  const row = { name: 'AI reading', note: 'Finds the required skills in each ad', done: false };
  if (scout.phase === 'done' && !scout.reading) return { ...row, status: 'Not set up' };
  if (!scout.reading) return { ...row, status: 'Waiting' };
  const { done, total, stopped } = scout.reading;
  if (stopped) return { ...row, note: 'Daily limit reached. The rest are read later', status: `${done} of ${total}` };
  if (total === 0) return { ...row, note: 'No new ads to read', status: 'Done', done: true };
  return { ...row, status: `${done} of ${total}`, done: scout.phase === 'done' };
}

export function ScoutScreen({ scout, jobs, onRetry, onContinue }: Props) {
  const failed = scout?.phase === 'failed';
  const ready = scout?.phase === 'reading' || scout?.phase === 'done';
  const visible = jobs.filter((job) => job.onRadar && !job.hidden);
  const scored = ready
    ? visible.flatMap(({ id, score }) => (score === null ? [] : [{ id, score }])).slice(0, MAX_ON_RADAR)
    : [];
  const points = layoutRadar(scored, 6);

  const rows: Row[] = scout
    ? [
        sourceRow('Company career pages', 'Greenhouse, Lever and Ashby boards', scout.sources.filter(({ id }) => id !== 'arbeitnow')),
        sourceRow('Arbeitnow', 'Jobs across Europe and remote', scout.sources.filter(({ id }) => id === 'arbeitnow')),
        readingRow(scout),
      ]
    : [];

  return (
    <main className="scout">
      <div className="scout-radar" aria-hidden="true">
        <svg viewBox="0 0 100 100" fill="none" stroke="#33565E" strokeWidth="0.35">
          <circle cx="50" cy="50" r="49" fill="#122930" />
          <circle cx="50" cy="50" r="38" />
          <circle cx="50" cy="50" r="30" />
          <circle cx="50" cy="50" r="22" />
        </svg>
        {!failed && scout?.phase !== 'done' && <div className="sweep strong" />}
        {scored.map(({ id, score }) => {
          const { left, top } = points.get(id)!;
          const colour = score >= 75 ? 'strong' : score >= 50 ? 'good' : 'low';
          return <div key={id} className={`found ${colour}`} style={{ left: `${left}%`, top: `${top}%` }} />;
        })}
      </div>
      <div className="scout-text">
        <h1 aria-live="polite">
          {failed ? 'The check did not finish' : ready ? `${visible.length} internships found` : 'Scouting for internships'}
        </h1>
        {failed ? (
          <p>No job source could be read. Check your internet connection, then try again.</p>
        ) : (
          <ul className="scout-rows">
            {rows.map((row) => (
              <li key={row.name}>
                <div>
                  <div className="scout-name">{row.name}</div>
                  <div className="scout-note">{row.note}</div>
                </div>
                <div className={row.done ? 'scout-status done' : 'scout-status'}>{row.status}</div>
              </li>
            ))}
          </ul>
        )}
        <div className="scout-actions">
          {failed && (
            <button className="primary" onClick={onRetry}>
              Try again
            </button>
          )}
          <button className={ready ? 'primary' : 'outline-orange'} onClick={onContinue}>
            {ready ? 'Show my matches' : failed ? 'Show saved internships' : 'Skip ahead'}
          </button>
        </div>
      </div>
    </main>
  );
}
