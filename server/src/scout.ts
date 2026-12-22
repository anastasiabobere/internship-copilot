import { groqFromEnv } from './ai/groq.ts';
import { readAndReport } from './ai/read-pending.ts';
import { db } from './db.ts';
import { errorMessage } from './http.ts';
import { runScout } from './run-scout.ts';
import { sources } from './sources/index.ts';

try {
  console.log(`Scouting ${sources.length} sources...`);
  const { runId, status, summaries } = await runScout();

  console.table(
    Object.fromEntries(
      summaries.map(({ source, errors, ...counts }) => [source, { ...counts, errors: errors.length }]),
    ),
  );
  for (const { source, errors } of summaries) {
    for (const error of errors) console.warn(`[${source}] ${error}`);
  }
  console.log(`Run ${runId}: ${status}. Internships in the database: ${await db.job.count()}`);
  if (status === 'failed') process.exitCode = 1;

  await readAndReport(groqFromEnv());
} catch (error) {
  console.error(`Scout failed: ${errorMessage(error)}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
