import { defineConfig } from 'vitest/config';

// "npm test" needs no database. "npm run test:api" does.
export default defineConfig({ test: { include: ['test/*.test.ts'] } });
