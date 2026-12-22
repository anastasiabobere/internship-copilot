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

/** Every skill from the fixed list that appears in the text, under its one official name. */
export function findSkills(text: string): string[] {
  return patterns.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name);
}
