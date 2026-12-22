import { groqFromEnv } from './ai/groq.ts';
import { readAndReport } from './ai/read-pending.ts';
import { db } from './db.ts';
import { errorMessage } from './http.ts';

try {
  if (process.argv.includes('--retry-failed')) {
    const { count } = await db.extraction.updateMany({
      where: { status: 'failed' },
      data: { status: 'pending' },
    });
    console.log(`${count} failed ad(s) will be read again.`);
  }
  await readAndReport(groqFromEnv());
} catch (error) {
  console.error(`Extraction failed: ${errorMessage(error)}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
