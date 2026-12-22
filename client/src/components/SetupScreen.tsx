import { type FormEvent, useState } from 'react';
import type { Place, Profile, Settings } from '../api.ts';
import { Intro } from './Intro.tsx';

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
  profile: Profile;
  allSkills: string[];
  onSave: (settings: Partial<Settings>) => Promise<void>;
  onCancel: () => void;
}

export function SetupScreen({ profile, allSkills, onSave, onCancel }: Props) {
  const [name, setName] = useState(profile.name);
  const [skills, setSkills] = useState(profile.skills);
  const isNew = profile.skills.length === 0;
  const [places, setPlaces] = useState<Place[]>(isNew ? ['riga', 'remote', 'europe'] : profile.places);
  const [emailAlerts, setEmailAlerts] = useState(profile.emailAlerts);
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
    await onSave({ name: name.trim(), skills, places, emailAlerts });
    setSaving(false);
  };

  return (
    <main className="setup">
      <Intro />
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
              <button type="button" key={skill} className="chip" aria-pressed={skills.includes(skill)} onClick={() => setSkills((list) => toggle(list, skill))}>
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
              <button type="button" key={id} className="chip" aria-pressed={places.includes(id)} onClick={() => setPlaces((list) => toggle(list, id))}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={emailAlerts} onChange={(event) => setEmailAlerts(event.target.checked)} />
          <span>Email me when there are new strong matches. At most one email a day.</span>
        </label>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="primary big" disabled={saving}>
          {isNew ? 'Start scouting' : 'Save changes'}
        </button>
        {!isNew && (
          <button type="button" className="link" onClick={onCancel}>
            Back without saving
          </button>
        )}
      </form>
    </main>
  );
}
