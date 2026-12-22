import { afterEach, expect, it, vi } from 'vitest';
import { AdRejectedError, askGroq, GroqUnavailableError } from '../src/ai/groq.ts';

const question = { system: 's', user: 'u', schemaName: 'test', schema: {} };
const ask = () => askGroq('test-key', 'test-model', question, 1);
const good = () => Response.json({ choices: [{ message: { content: '{"a":1}' } }] });
const bad = (status: number, headers = {}) => new Response('', { status, headers });

const respond = (...responses: Response[]) => {
  const mock = vi.fn<typeof fetch>();
  for (const response of responses) mock.mockResolvedValueOnce(response);
  vi.stubGlobal('fetch', mock);
  return mock;
};
afterEach(() => vi.unstubAllGlobals());

it('waits and retries after a short limit or a server error', async () => {
  const mock = respond(bad(429, { 'retry-after': '0.001' }), bad(503), good());
  await expect(ask()).resolves.toBe('{"a":1}');
  expect(mock).toHaveBeenCalledTimes(3);
});

it('stops at once when the daily limit is reached', async () => {
  const mock = respond(bad(429, { 'retry-after': '1200' }), good());
  await expect(ask()).rejects.toThrow('Try again in about 20 min');
  expect(mock).toHaveBeenCalledTimes(1);
});

it('stops for a wrong key and never shows the key', async () => {
  respond(bad(401));
  const error = await ask().catch((problem: Error) => problem);
  expect(error).toBeInstanceOf(GroqUnavailableError);
  expect(String(error)).not.toContain('test-key');
});

it('rejects only this ad for other client errors', async () => {
  respond(bad(413));
  await expect(ask()).rejects.toBeInstanceOf(AdRejectedError);
});
