export const HOURS = ['part', 'full'] as const;
export type Hours = (typeof HOURS)[number];

const PER_WEEK = '\\s?(h|hours|hrs|std|stunden|uur|heures|stundas)(?!\\p{L})';
const PART = new RegExp(
  `(?<!\\p{L})(part[- ]?time|teilzeit|temps partiel|deeltijd|nepiln\\p{L}* (darba )?(laik|slodz)|working student|werkstudent|` +
    `(?<![\\d.,])(1\\d|2[0-4])${PER_WEEK})`,
  'iu',
);
const FULL = new RegExp(
  // Not "every full-time employee" or "a full-time career after the internship".
  `(?<!\\p{L})(?<!(into|after|every|to|with) (an? )?)((full[- ]?time|vollzeit|temps plein|voltijd)(?![- ]?(stud|offer|enrol|employee|hire|start|(\\p{L}+ )?career))|` +
    `piln\\p{L}* (darba )?(laik|slodz)|(?<![\\d.,])(3[5-9]|40)${PER_WEEK})`,
  'iu',
);

/**
 * Part-time, full-time or both. Empty means the ad does not say, and then we do not guess.
 * The source's own labels and the title are clearer than the long text, so they go first.
 */
export function hoursOf(job: { title: string; jobTypes: string[]; description: string }): Hours[] {
  for (const text of [[job.title, ...job.jobTypes].join('\n'), job.description]) {
    const found = HOURS.filter((hours) => (hours === 'part' ? PART : FULL).test(text));
    if (found.length > 0) return found;
  }
  return [];
}
