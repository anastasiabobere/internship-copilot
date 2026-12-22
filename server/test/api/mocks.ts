import { vi } from 'vitest';

// The API tests must not call the real job sources or Groq, or send real emails.
vi.mock('../../src/run-scout.ts', () => ({ runScout: vi.fn() }));
vi.mock('../../src/ai/groq.ts', async (original) => ({ ...(await original<object>()), groqFromEnv: () => null }));
vi.mock('../../src/email.ts', async (original) => ({
  ...(await original<typeof import('../../src/email.ts')>()),
  sendEmail: vi.fn(async () => {}),
}));
