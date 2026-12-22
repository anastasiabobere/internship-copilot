import { afterEach, expect, it, vi } from 'vitest';
import { getJson } from '../src/http.ts';

const respond = (...statuses: number[]) => {
  const mock = vi.fn<typeof fetch>();
  for (const status of statuses) mock.mockResolvedValueOnce(Response.json({ ok: true }, { status }));
  vi.stubGlobal('fetch', mock);
  return mock;
};
afterEach(() => vi.unstubAllGlobals());

it('retries a server error', async () => {
  const mock = respond(503, 200);
  await expect(getJson('https://example.com', 1)).resolves.toEqual({ ok: true });
  expect(mock).toHaveBeenCalledTimes(2);
});

it('gives up after two retries', async () => {
  const mock = respond(500, 500, 500, 200);
  await expect(getJson('https://example.com', 1)).rejects.toThrow('HTTP 500');
  expect(mock).toHaveBeenCalledTimes(3);
});

it('does not retry a missing board', async () => {
  const mock = respond(404, 200);
  await expect(getJson('https://example.com', 1)).rejects.toThrow('HTTP 404');
  expect(mock).toHaveBeenCalledTimes(1);
});
