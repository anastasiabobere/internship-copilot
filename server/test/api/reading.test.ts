import { afterAll, beforeAll, expect, it } from 'vitest';
import { EXTRACTION_VERSION } from '../../src/ai/extract.ts';
import { type AskModel, AdRejectedError } from '../../src/ai/groq.ts';
import { readPendingAds } from '../../src/ai/read-pending.ts';
import { db } from '../../src/db.ts';
import { addJob, newUser, startApi, stopApi } from './helpers.ts';

beforeAll(startApi);
afterAll(stopApi);

it('reads wanted ads first, then the rest, and each only once', async () => {
  const eva = await newUser('eva@example.com');
  await eva.put('/api/me', { skills: ['Excel'], roles: ['finance'], places: ['europe'] });
  await addJob({ title: 'Software Intern', status: 'pending' });
  await addJob({ title: 'Finance Intern, read by an older version', skills: ['Excel'] });
  await addJob({ title: 'Finance Intern', status: 'pending' });

  const order: string[] = [];
  const ask: AskModel = async ({ user }) => {
    order.push(user.split('\n')[1]!);
    if (user.includes('older')) throw new AdRejectedError('HTTP 413');
    return JSON.stringify({ is_internship: true, required_skills: [], location: null, deadline: null });
  };
  await readPendingAds(ask, 'fake');
  expect([...new Set(order)]).toEqual(['Finance Intern', 'Finance Intern, read by an older version', 'Software Intern']);

  // A failed second reading keeps the older result.
  const old = await db.job.findFirstOrThrow({ where: { title: { contains: 'older' } }, include: { extraction: true } });
  expect(old.extraction).toMatchObject({ status: 'done', skills: ['Excel'], version: EXTRACTION_VERSION });

  order.length = 0;
  await readPendingAds(ask, 'fake');
  expect(order).toEqual([]);
});
