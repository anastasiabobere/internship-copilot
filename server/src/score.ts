const simple = (skills: string[]) => new Set(skills.map((skill) => skill.toLowerCase()));

/**
 * How many of the required skills the user has, from 0 to 100.
 * Null means the ad lists no skills, so there is nothing to compare.
 */
export function matchScore(userSkills: string[], requiredSkills: string[]): number | null {
  const required = simple(requiredSkills);
  if (required.size === 0) return null;
  const owned = simple(userSkills);
  const matched = [...required].filter((skill) => owned.has(skill)).length;
  return Math.round((100 * matched) / required.size);
}
