import { countries } from './config/countries.ts';
import type { SourceId } from './types.ts';

/** What a user can pick: Riga, remote, all of Europe, or single countries. */
export const places = [
  { id: 'riga', name: 'Riga' },
  { id: 'remote', name: 'Remote' },
  { id: 'europe', name: 'All of Europe' },
  ...countries.map(({ id, name }) => ({ id, name })),
];

const words = (list: string) =>
  new RegExp(`(?<![a-z])(${list.trim().split(/\s*[,\n]\s*/).join('|')})(?![a-z])`);

const RIGA = /(?<![a-z])riga(?![a-z])|^\s*latvi(a|ja)\s*$/;
const REMOTE = words('remote, homeoffice, home office, work from home');
const EUROPE = words('europe, eu, emea');
const COUNTRIES = countries.map(({ id, words: list, code }) => ({
  id,
  name: words(list),
  /** Snowflake writes "DE-Berlin" and "PL-Warsaw". */
  code: code ? new RegExp(`(^|[\\s-])${code}-`) : null,
}));

const ELSEWHERE = words(`
  usa, us, united states, canada, mexico, brazil, chile, argentina, singapore, south korea, japan, china,
  hong kong, taiwan, india, australia, new zealand, israel, united arab emirates, south africa,
  new york, san francisco, seattle, palo alto, menlo park, mountain view, bellevue, austin, boston, chicago,
  denver, honolulu, los angeles, atlanta, pittsburgh, raleigh, washington, toronto, vancouver, montreal,
  seoul, tokyo, sydney, bangalore, bengaluru
`);
/** "Austin, TX" or "Denver, CO". Checked with capitals, so ordinary words do not match. */
const US_STATE = /, (AZ|CA|CO|DC|FL|GA|HI|IL|MA|NC|NJ|NY|OR|PA|TX|UT|VA|WA)\b/;

const simplify = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

function read(text: string): string[] {
  const simple = simplify(text);
  const found = COUNTRIES.filter(({ name, code }) => name.test(simple) || code?.test(text)).map(({ id }) => id);
  const inEurope = found.length > 0 || EUROPE.test(simple);
  if (!inEurope && (ELSEWHERE.test(simple) || US_STATE.test(text))) return ['elsewhere'];
  return [
    ...(RIGA.test(simple) ? ['riga'] : []),
    ...(REMOTE.test(simple) ? ['remote'] : []),
    ...(inEurope ? ['europe'] : []),
    ...found,
  ];
}

export interface PlaceInput {
  source: SourceId;
  title: string;
  location: string | null;
  remote: boolean | null;
  /** The location the AI found in the ad's text. */
  foundLocation?: string | null;
}

/**
 * Every place a job belongs to, for example ["riga", "europe", "latvia"].
 * "elsewhere" means outside Europe and "unclear" means the ad does not say.
 */
export function placesOf(job: PlaceInput): string[] {
  // "In-Office" says nothing, so then look at the title ("Intern - Lisbon") and the ad's text.
  let places: string[] = [];
  for (const text of [job.location, job.title, job.foundLocation]) {
    if (text) places = read(text);
    if (places.length > 0) break;
  }
  if (places[0] === 'elsewhere') return places;
  if (job.remote && !places.includes('remote')) places.push('remote');
  // Arbeitnow only lists jobs in Europe, including many towns we do not know by name.
  if (job.source === 'arbeitnow' && !places.includes('europe')) places.push('europe');
  return places.length > 0 ? places : ['unclear'];
}
