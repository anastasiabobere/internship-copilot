import { type FormEvent, useState } from 'react';
import type { Hours, Options, Profile, Settings } from '../api.ts';
import { Chips } from './Chips.tsx';
import { Intro } from './Intro.tsx';
import { SkillPicker } from './SkillPicker.tsx';

const HOURS: { id: Hours; name: string }[] = [
  { id: 'part', name: 'Part-time' },
  { id: 'full', name: 'Full-time' },
];
/** Shown first. The countries open with a button. */
const MAIN_PLACES = ['riga', 'remote', 'europe'];

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

interface Props {
  profile: Profile;
  options: Options;
  onSave: (settings: Partial<Settings>) => Promise<void>;
  onCancel: () => void;
}

export function SetupScreen({ profile, options, onSave, onCancel }: Props) {
  const isNew = profile.skills.length === 0;
  const [name, setName] = useState(profile.name);
  const [roles, setRoles] = useState(profile.roles);
  const [skills, setSkills] = useState(profile.skills);
  const [hours, setHours] = useState(profile.hours);
  const [places, setPlaces] = useState(isNew ? MAIN_PLACES : profile.places);
  const [showCountries, setShowCountries] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(profile.emailAlerts);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const shownPlaces = options.places.filter(
    ({ id }) => showCountries || MAIN_PLACES.includes(id) || places.includes(id),
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (skills.length === 0) return setProblem('Pick at least one skill, so the scout can compare it with the ads.');
    if (places.length === 0) return setProblem('Pick at least one place.');
    setProblem('');
    setSaving(true);
    await onSave({ name: name.trim(), roles, skills, hours, places, emailAlerts });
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
          <legend>What kind of internship</legend>
          <p className="hint">Pick none to see every kind.</p>
          <Chips options={options.roles} picked={roles} onToggle={(id) => setRoles((list) => toggle(list, id))} />
        </fieldset>
        <SkillPicker options={options} roles={roles} picked={skills} onToggle={(skill) => setSkills((list) => toggle(list, skill))} />
        <fieldset>
          <legend>Working hours</legend>
          <p className="hint">Pick none if both are fine. Ads that do not say stay on your radar.</p>
          <Chips options={HOURS} picked={hours} onToggle={(id) => setHours((list) => toggle(list, id as Hours))} />
        </fieldset>
        <fieldset>
          <legend>Where you could work</legend>
          {places.includes('europe') && showCountries && (
            <p className="hint">Switch off “All of Europe” to see only the countries you pick.</p>
          )}
          <Chips options={shownPlaces} picked={places} onToggle={(id) => setPlaces((list) => toggle(list, id))} />
          <button type="button" className="link" aria-expanded={showCountries} onClick={() => setShowCountries(!showCountries)}>
            {showCountries ? 'Show fewer countries' : 'Choose countries'}
          </button>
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
