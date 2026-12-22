import { useLayoutEffect, useRef, useState } from 'react';
import type { Job } from '../api.ts';
import { layoutRadar } from '../radar.ts';

export type ScoredJob = Job & { score: number };

interface Props {
  jobs: ScoredJob[];
  /** How many scored jobs there are, including those that do not fit on the radar. */
  total: number;
  selectedId: number | undefined;
  onPick: (id: number) => void;
}

/** Dot sizes from styles.css, plus a little air. */
const dotGap = (width: number) => (width < 480 ? 42 : 52);

export function Radar({ jobs, total, selectedId, onPick }: Props) {
  const disc = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // The dots are drawn once the width is known, so they do not slide around when the page opens.
  useLayoutEffect(() => {
    const element = disc.current!;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const points = layoutRadar(jobs, (100 * dotGap(width)) / width);
  // A fixed order keeps each button in place in the page, so a dot can slide when scores change.
  const inOrder = width === 0 ? [] : [...jobs].sort((a, b) => a.id - b.id);
  return (
    <section className="radar" aria-label="Match radar">
      <div className="disc" ref={disc}>
        <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="#33565E" strokeWidth="0.3">
          <circle cx="50" cy="50" r="49" fill="#122930" />
          <circle cx="50" cy="50" r="38" />
          <circle cx="50" cy="50" r="30" />
          <circle cx="50" cy="50" r="22" fill="#17343C" />
          <path d="M50 1V99M1 50H99" />
        </svg>
        <div aria-hidden="true" className="sweep soft" />
        <div aria-hidden="true" className="ring inner">75%</div>
        <div aria-hidden="true" className="ring middle">50%</div>
        <div aria-hidden="true" className="ring outer">25%</div>
        <div aria-hidden="true" className="you">You</div>
        {inOrder.map((job) => {
          const { left, top } = points.get(job.id)!;
          return (
            <button
              key={job.id}
              className={`blip ${job.score >= 75 ? 'strong' : job.score >= 50 ? 'good' : 'low'}`}
              style={{ left: `${left.toFixed(2)}%`, top: `${top.toFixed(2)}%` }}
              aria-label={`${job.title} at ${job.company}, ${job.score} percent match`}
              aria-pressed={job.id === selectedId}
              onClick={() => onPick(job.id)}
            >
              {job.score}
            </button>
          );
        })}
      </div>
      <p>
        {jobs.length === 0
          ? 'No scored internships yet. They appear here once the AI has read their ads.'
          : `Closer to you means more of the required skills are already yours.${total > jobs.length ? ` Showing the best ${jobs.length} of ${total}.` : ''}`}
      </p>
    </section>
  );
}
