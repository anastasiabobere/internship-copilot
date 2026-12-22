import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/api/database.ts';

export default defineConfig({
  test: {
    include: ['test/api/*.test.ts'],
    globalSetup: './test/api/database.ts',
    env: { DATABASE_URL: testDatabaseUrl() },
  },
});
