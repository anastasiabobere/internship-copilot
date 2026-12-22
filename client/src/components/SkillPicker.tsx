import { type KeyboardEvent, useState } from 'react';
import type { Options } from '../api.ts';
import { Chips } from './Chips.tsx';

const LANGUAGES = 'Languages';
const FEW = 8;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const asOptions = (names: string[]) => names.map((name) => ({ id: name, name }));

interface Props {
  options: Options;
  /** The chosen roles decide which skills are offered first. */
  roles: string[];
  picked: string[];
  onToggle: (skill: string) => void;
}

export function SkillPicker({ options, roles, picked, onToggle }: Props) {
  const [text, setText] = useState('');
  const [showAll, setShowAll] = useState(false);

  const groups = options.skillGroups;
  const all = groups.flatMap((group) => group.skills);
  const languages = groups.find(({ name }) => name === LANGUAGES)!.skills.map(({ name }) => name);

  // Without a role, offer the first few skills of every role.
  const chosen = options.roles.filter(({ id }) => roles.includes(id));
  const suggested =
    chosen.length > 0
      ? chosen.flatMap((role) => role.suggested)
      : options.roles.flatMap((role) => role.suggested.slice(0, 2));
  const isLanguage = (skill: string) => languages.includes(skill);
  const shown = [...new Set([...suggested, ...picked.filter((skill) => !isLanguage(skill))])];

  const typed = text.trim().replace(/\s+/g, ' ');
  const search = typed.toLowerCase();
  const names = ({ name, aliases = [] }: (typeof all)[number]) => [name, ...aliases];
  const exact = all.find((skill) => names(skill).some((word) => same(word, typed)));
  const found = all
    .filter((skill) => names(skill).some((word) => word.toLowerCase().startsWith(search)))
    .concat(all.filter((skill) => skill.name.toLowerCase().includes(search)))
    .map(({ name }) => name);
  const matches = [...new Set([...(exact ? [exact.name] : []), ...found])].slice(0, FEW);

  const add = (skill: string) => {
    if (!picked.some((other) => same(other, skill))) onToggle(skill);
    setText('');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // Enter adds the skill. It must not send the whole form.
    if (typed) add(exact?.name ?? typed);
  };

  return (
    <>
      <fieldset>
        <legend>Skills you have</legend>
        <label className="field">
          <span className="hint">Search, or type your own and press Enter</span>
          <input value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} maxLength={60} autoComplete="off" enterKeyHint="done" />
        </label>
        {typed && (
          <div className="skill-results">
            <Chips options={asOptions(matches)} picked={picked} onToggle={(skill) => { onToggle(skill); setText(''); }} />
            {!exact && (
              <button type="button" className="link" onClick={() => add(typed)}>Add “{typed}” as my own skill</button>
            )}
          </div>
        )}
        <Chips options={asOptions(shown)} picked={picked} onToggle={onToggle} />
        <button type="button" className="link" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer skills' : `Show all ${all.length - languages.length} skills`}
        </button>
        {showAll &&
          groups.filter(({ name }) => name !== LANGUAGES).map(({ name, skills }) => (
            <div className="skill-group" key={name}>
              <h3>{name}</h3>
              <Chips options={asOptions(skills.map((skill) => skill.name))} picked={picked} onToggle={onToggle} />
            </div>
          ))}
      </fieldset>
      <fieldset>
        <legend>Languages you can work in</legend>
        <Chips
          options={asOptions(languages.filter((language, index) => showAll || index < FEW || picked.includes(language)))}
          picked={picked}
          onToggle={onToggle}
        />
      </fieldset>
    </>
  );
}
