import 'dotenv/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { type Ad, extractFacts } from '../src/ai/extract.ts';
import { GroqUnavailableError, groqFromEnv } from '../src/ai/groq.ts';
import { extra, measure, missing } from './metrics.ts';

interface Labels {
  checkedByHand: boolean;
  ads: { id: string; title: string; skills: string[] }[];
}

const readJson = <T>(path: string) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T;
const percent = (value: number | null) => (value === null ? 'n/a' : `${Math.round(value * 100)}%`);

const groq = groqFromEnv();
if (!groq) throw new Error('Set GROQ_API_KEY and GROQ_MODEL in server/.env.');
const labels = readJson<Labels>('./labels.json');

// Always asks the model again, so a changed prompt shows its real effect.
const results = [];
const failures: string[] = [];
let stopped: string | null = null;
for (const { id, title, skills } of labels.ads) {
  try {
    const result = await extractFacts(readJson<Ad>(`./ads/${id}.json`), groq.ask);
    if (!result.ok) {
      failures.push(`${title}: ${result.error}`);
      continue;
    }
    const entry = { id, title, expected: skills, found: result.facts.skills };
    results.push(entry);
    const wrong = [
      ...missing(entry).map((skill) => `missed ${skill}`),
      ...extra(entry).map((skill) => `extra ${skill}`),
    ];
    console.log(`${wrong.length ? 'DIFF' : 'OK  '} ${title}${wrong.length ? `: ${wrong.join(', ')}` : ''}`);
  } catch (error) {
    if (!(error instanceof GroqUnavailableError)) throw error;
    stopped = error.message;
    break;
  }
}

const total = measure(results);
const { precision, recall } = total;
console.log(`\nModel: ${groq.model}. Ads measured: ${results.length} of ${labels.ads.length}`);
console.log(`Precision: ${percent(precision)} (${total.correct} of ${total.found} found skills are correct)`);
console.log(`Recall:    ${percent(recall)} (${total.correct} of ${total.expected} correct skills were found)`);
if (!labels.checkedByHand) console.warn('Draft result: a person has not checked labels.json yet.');
for (const failure of failures) console.warn(`Failed: ${failure}`);
if (stopped) console.warn(`Incomplete: ${stopped}`);

if (results.length === labels.ads.length) {
  const report = {
    date: new Date().toISOString().slice(0, 10),
    model: groq.model,
    checkedByHand: labels.checkedByHand,
    ...total,
    results,
  };
  writeFileSync(new URL('./results.json', import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
} else {
  console.warn('results.json was not updated, because some ads were not measured.');
  process.exitCode = 1;
}
