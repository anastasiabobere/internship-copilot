import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/api/database.ts';

export default defineConfig({
  test: {
    include: ['test/api/*.test.ts'],
    globalSetup: './test/api/database.ts',
    setupFiles: './test/api/mocks.ts',
    fileParallelism: false, // The files share one database.
    env: {
      DATABASE_URL: testDatabaseUrl(),
      BETTER_AUTH_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
      APP_URL: 'http://localhost:5173',
    },
  },
});
