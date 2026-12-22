import { skills } from './config/skills.ts';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/**
 * One pattern per skill. A match may not touch another letter or digit, nor "+", "#" or "&",
 * so "Java" is not found in "JavaScript", "C" not in "C++", and "R" not in "R&D".
 */
const patterns = skills.map(({ name, aliases = [], caseSensitive }) => ({
  name,
  pattern: new RegExp(
    `(?<![\\p{L}\\p{N}&.])(${[name, ...aliases].map(escape).join('|')})(?![\\p{L}\\p{N}+#&])`,
    caseSensitive ? 'u' : 'iu',
  ),
}));

const officialNames = new Map(
  skills.flatMap(({ name, aliases = [] }) => [name, ...aliases].map((word) => [word.toLowerCase(), name])),
);

/** "js" becomes "JavaScript". A skill that is not in our list stays as the user wrote it. */
export const toSkillName = (text: string) => officialNames.get(text.toLowerCase()) ?? text;

/** Capitals do not matter, because skills outside our list are written in many ways. */
export function splitSkills(userSkills: string[], requiredSkills: string[]) {
  const owned = new Set(userSkills.map((skill) => skill.toLowerCase()));
  const isOwned = (skill: string) => owned.has(skill.toLowerCase());
  return {
    have: requiredSkills.filter(isOwned),
    missing: requiredSkills.filter((skill) => !isOwned(skill)),
  };
}

/** Every skill from the fixed list that appears in the text, under its one official name. */
export function findSkills(text: string): string[] {
  return patterns.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name);
}
