import { useEffect, useRef, useState } from 'react';
import type { Job, Stage } from '../api.ts';
import { dateText, noScoreText, placeText, STAGES } from '../text.ts';

interface Props {
  jobs: Job[];
  onMove: (id: number, stage: Stage | null) => Promise<boolean>;
}

export function TrackerScreen({ jobs, onMove }: Props) {
  const [message, setMessage] = useState('');
  const [movedId, setMovedId] = useState<number | null>(null);
  const page = useRef<HTMLElement>(null);

  // A moved card is drawn again in another column, so give it back the keyboard focus.
  useEffect(() => {
    if (movedId === null) return;
    page.current?.querySelector<HTMLElement>(`[data-card="${movedId}"], h1`)?.focus();
    page.current?.querySelector<HTMLElement>(`[data-card="${movedId}"]`)?.focus();
    setMovedId(null);
  }, [movedId]);

  const move = async (job: Job, index: number) => {
    const stage = STAGES[index];
    if (!(await onMove(job.id, stage?.id ?? null))) return;
    setMessage(stage ? `${job.title} moved to ${stage.name}` : `${job.title} removed from the tracker`);
    setMovedId(job.id);
  };

  return (
    <main className="tracker" ref={page}>
      <h1 tabIndex={-1}>Your applications</h1>
      <p className="sr-only" role="status">{message}</p>
      <div className="columns">
        {STAGES.map((stage, index) => {
          const cards = jobs.filter((job) => job.stage === stage.id);
          return (
            <section key={stage.id} aria-label={stage.name}>
              <h2><span>{stage.name}</span><span className="count">{cards.length}</span></h2>
              {cards.map((job) => (
                <article key={job.id} data-card={job.id} tabIndex={-1}>
                  <div>
                    <h3>
                      <a href={job.url} target="_blank" rel="noopener noreferrer">
                        {job.title}<span className="sr-only"> (opens the ad in a new tab)</span>
                      </a>
                    </h3>
                    <div className="card-company">{job.company}, {placeText(job)}</div>
                  </div>
                  <div className="card-meta">
                    <span>{job.score === null ? noScoreText(job) : `${job.score}% match`}</span>
                    <span>{job.deadline ? `By ${dateText(job.deadline)}` : 'No deadline'}</span>
                  </div>
                  <div className="card-actions">
                    <button className="outline-dark" onClick={() => void move(job, index - 1)}>
                      {index === 0 ? 'Remove' : 'Back'}<span className="sr-only">: {job.title}</span>
                    </button>
                    {stage.next && (
                      <button className="primary" onClick={() => void move(job, index + 1)}>
                        {stage.next}<span className="sr-only">: {job.title}</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
              {cards.length === 0 && <p>{stage.hint}</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
