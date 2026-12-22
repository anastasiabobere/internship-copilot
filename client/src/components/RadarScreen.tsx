import { useEffect, useRef, useState } from 'react';
import type { Job, Profile, Stage } from '../api.ts';
import { MAX_ON_RADAR } from '../radar.ts';
import { Detail } from './Detail.tsx';
import { JobList } from './JobList.tsx';
import { Radar, type ScoredJob } from './Radar.tsx';

interface Props {
  profile: Profile;
  jobs: Job[];
  onLearn: (skill: string) => Promise<boolean>;
  onChange: (id: number, change: { stage?: Stage | null; hidden?: boolean }) => Promise<boolean>;
  onUnhide: (ids: number[]) => void;
  onEdit: () => void;
  onTracker: () => void;
}

export function RadarScreen({ profile, jobs, onLearn, onChange, onUnhide, onEdit, onTracker }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const detail = useRef<HTMLElement>(null);

  const visible = jobs.filter((job) => !job.hidden);
  const hidden = jobs.filter((job) => job.hidden);
  const selected = visible.find((job) => job.id === selectedId) ?? visible[0];
  // Stay on the shown job when new scores change the order, so a click never hits another job.
  const shownId = selected?.id ?? null;
  useEffect(() => setSelectedId(shownId), [shownId]);

  const scored = visible.filter((job): job is ScoredJob => job.score !== null);
  const strong = scored.filter((job) => job.score >= 75).length;

  const pick = (id: number) => {
    setSelectedId(id);
    setMessage('');
    // On a phone the details are below the radar, so bring them into view.
    if (window.matchMedia('(max-width: 900px)').matches) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }));
    }
  };

  const learn = async (job: Job, skill: string) => {
    if (!(await onLearn(skill))) return;
    setMessage(`${job.title}: ${skill} added to your skills. Your scores are updated.`);
    detail.current?.focus({ preventScroll: true }); // The clicked button is gone now.
  };

  const countText = strong === 1 ? '1 strong match' : `${strong || 'no'} strong matches`;
  return (
    <main className="radar-screen">
      <JobList
        greeting={profile.name ? `${profile.name}, you have ${countText}` : countText[0]!.toUpperCase() + countText.slice(1)}
        jobs={visible}
        selectedId={selected?.id}
        hiddenCount={hidden.length}
        onPick={pick}
        onUnhide={() => onUnhide(hidden.map((job) => job.id))}
        onEdit={onEdit}
      />
      <Radar jobs={scored.slice(0, MAX_ON_RADAR)} total={scored.length} selectedId={selected?.id} onPick={pick} />
      <section className="detail" aria-label="Selected internship" tabIndex={-1} ref={detail}>
        <p className="sr-only" role="status">{message}</p>
        {selected ? (
          <Detail
            job={selected}
            onLearn={(skill) => learn(selected, skill)}
            onSave={() => (selected.stage ? onTracker() : void onChange(selected.id, { stage: 'saved' }))}
            onHide={() => void onChange(selected.id, { hidden: true })}
          />
        ) : hidden.length > 0 ? (
          <>
            <h2>Nothing left to review</h2>
            <p>Bring back the hidden ones, or check again later.</p>
          </>
        ) : (
          <>
            <h2>No internships here yet</h2>
            <p>The scout looks again every morning. You can also add more places or kinds of internship to your search.</p>
          </>
        )}
      </section>
    </main>
  );
}
