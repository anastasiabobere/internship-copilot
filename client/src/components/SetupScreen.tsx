import { type FormEvent, useState } from 'react';
import type { Place, Profile } from '../api.ts';

/** Shown first. The rest of the list opens with a button. */
const FEATURED = [
  'JavaScript', 'React', 'Node.js', 'Python', 'Playwright', 'Git',
  'Qiskit', 'TypeScript', 'SQL', 'Docker', 'GitHub Actions', 'Java',
];
const PLACES: { id: Place; name: string }[] = [
  { id: 'riga', name: 'Riga' },
  { id: 'remote', name: 'Remote' },
  { id: 'europe', name: 'Europe' },
];

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

interface Props {
  /** Null the first time. */
  profile: Profile | null;
  allSkills: string[];
  onSave: (profile: Profile) => Promise<void>;
  onCancel: () => void;
}

export function SetupScreen({ profile, allSkills, onSave, onCancel }: Props) {
  const [name, setName] = useState(profile?.name ?? '');
  const [skills, setSkills] = useState(profile?.skills ?? []);
  const [places, setPlaces] = useState<Place[]>(profile?.places ?? ['riga', 'remote', 'europe']);
  const [showAll, setShowAll] = useState(false);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const others = allSkills.filter((skill) => !FEATURED.includes(skill));
  const shown = [...FEATURED, ...others.filter((skill) => showAll || skills.includes(skill))];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (skills.length === 0) return setProblem('Pick at least one skill, so the scout can compare it with the ads.');
    if (places.length === 0) return setProblem('Pick at least one place.');
    setProblem('');
    setSaving(true);
    await onSave({ name: name.trim(), skills, places });
    setSaving(false);
  };

  return (
    <main className="setup">
      <section className="setup-intro">
        <h1>Set it up once. Your scout keeps looking.</h1>
        <p>It checks job sources, reads each ad, and puts the internships that fit you closest to the centre.</p>
        <div className="setup-radar" aria-hidden="true">
          <svg viewBox="0 0 100 100" fill="none" stroke="#33565E" strokeWidth="0.35">
            <circle cx="50" cy="50" r="46" fill="#122930" />
            <circle cx="50" cy="50" r="34" />
            <circle cx="50" cy="50" r="22" />
            <circle cx="50" cy="50" r="10" />
            <path d="M50 4V96M4 50H96" />
          </svg>
          <div className="sweep" />
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="2" fill="#E9F1EE" />
            <circle cx="62" cy="38" r="3.4" fill="#FF8A3D" />
            <circle cx="37" cy="58" r="3.4" fill="#FF8A3D" />
            <circle cx="28" cy="30" r="2.8" fill="#9AD4E6" />
            <circle cx="73" cy="66" r="2.8" fill="#9AD4E6" />
            <circle cx="48" cy="83" r="2.4" fill="#5F868E" />
            <circle cx="84" cy="36" r="2.4" fill="#5F868E" />
          </svg>
        </div>
      </section>
      <form className="setup-form" onSubmit={submit}>
        <h2>Tell the scout what to look for</h2>
        <label className="field">
          First name (optional)
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="given-name" />
        </label>
        <fieldset>
          <legend>Skills you have</legend>
          <div className="chips">
            {shown.map((skill) => (
              <button type="button" key={skill} className="chip" aria-pressed={skills.includes(skill)} onClick={() => setSkills(toggle(skills, skill))}>
                {skill}
              </button>
            ))}
          </div>
          {others.length > 0 && (
            <button type="button" className="link" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer skills' : `Show all ${allSkills.length} skills`}
            </button>
          )}
        </fieldset>
        <fieldset>
          <legend>Where you could work</legend>
          <div className="chips">
            {PLACES.map(({ id, name: label }) => (
              <button type="button" key={id} className="chip" aria-pressed={places.includes(id)} onClick={() => setPlaces(toggle(places, id))}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="primary big" disabled={saving}>
          {profile ? 'Save changes' : 'Start scouting'}
        </button>
        {profile && (
          <button type="button" className="link" onClick={onCancel}>
            Back without saving
          </button>
        )}
        <p className="note">Your choices are saved only on this computer.</p>
      </form>
    </main>
  );
}
