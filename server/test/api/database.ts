import 'dotenv/config';
import { execSync } from 'node:child_process';

/** The API tests delete data, so they use their own database: "<your database>_api_test". */
export function testDatabaseUrl(): string {
  if (!process.env['DATABASE_URL']) throw new Error('DATABASE_URL is missing in server/.env');
  const url = new URL(process.env['DATABASE_URL']);
  if (!url.pathname.endsWith('_api_test')) url.pathname += '_api_test';
  return url.href;
}

/** Runs once before the API tests. Creates the test database if needed. */
export default function setup() {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: 'pipe',
  });
}
