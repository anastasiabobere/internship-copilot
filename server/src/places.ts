import type { SourceId } from './types.ts';

export type Place = 'riga' | 'remote' | 'europe' | 'elsewhere' | 'unclear';

const words = (list: string) =>
  new RegExp(`(?<![a-z])(${list.trim().split(/\s*[,\n]\s*/).join('|')})(?![a-z])`);

const RIGA = words('riga, latvia, latvija');
const REMOTE = words('remote, homeoffice, home office, work from home');

const EUROPE = words(`
  europe, eu, emea, dach, benelux, nordics, baltics,
  austria, belgium, bulgaria, croatia, cyprus, czechia, czech republic, denmark, estonia, finland,
  france, germany, deutschland, duitsland, greece, hungary, iceland, ireland, italy, lithuania, luxembourg,
  malta, netherlands, nederland, norway, poland, portugal, romania, serbia, slovakia, slovenia, spain, sweden,
  switzerland, schweiz, suisse, ukraine, united kingdom, uk, england, scotland, wales,
  aarhus, amsterdam, athens, barcelona, belgrade, berlin, berlijn, bristol, brussels, bucharest, budapest,
  cambridge, cologne, copenhagen, dublin, dusseldorf, edinburgh, essen, frankfurt, gdansk, geneva, hamburg,
  helsinki, koln, krakow, lausanne, leipzig, lisbon, london, lyon, madrid, manchester, milan, munich, munchen,
  oslo, paris, porto, prague, reykjavik, rome, rotterdam, sofia, stockholm, stuttgart, tallinn, utrecht,
  valencia, vienna, vilnius, warsaw, wroclaw, zurich
`);

const ELSEWHERE = words(`
  usa, us, united states, canada, mexico, brazil, chile, argentina, singapore, south korea, japan, china,
  hong kong, taiwan, india, australia, new zealand, israel, united arab emirates, south africa,
  new york, san francisco, seattle, palo alto, menlo park, mountain view, bellevue, austin, boston, chicago,
  denver, honolulu, los angeles, atlanta, pittsburgh, raleigh, washington, toronto, vancouver, montreal,
  seoul, tokyo, sydney, bangalore, bengaluru
`);
/** "Austin, TX" or "Denver, CO". Checked with capitals, so ordinary words do not match. */
const US_STATE = /, (AZ|CA|CO|DC|FL|GA|HI|IL|MA|NC|NJ|NY|OR|PA|TX|UT|VA|WA)\b/;
/** Snowflake writes "DE-Berlin" and "PL-Warsaw". */
const EUROPEAN_CODE = /(^|[\s-])(DE|PL|FR|NL|UK|ES|SE|CH|IE)-/;

const simplify = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

function read(text: string): Place[] {
  const simple = simplify(text);
  const inRiga = RIGA.test(simple);
  const inEurope = inRiga || EUROPE.test(simple) || EUROPEAN_CODE.test(text);
  if (!inEurope && (ELSEWHERE.test(simple) || US_STATE.test(text))) return ['elsewhere'];
  const places: Place[] = [];
  if (inRiga) places.push('riga');
  if (REMOTE.test(simple)) places.push('remote');
  if (inEurope) places.push('europe');
  return places;
}

export interface PlaceInput {
  source: SourceId;
  title: string;
  location: string | null;
  remote: boolean | null;
  /** The location the AI found in the ad's text. */
  foundLocation?: string | null;
}

/** Which of our place groups a job belongs to. A job can be in more than one. */
export function placesOf(job: PlaceInput): Place[] {
  // "In-Office" says nothing, so then look at the title ("Intern - Lisbon") and the ad's text.
  let places: Place[] = [];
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
