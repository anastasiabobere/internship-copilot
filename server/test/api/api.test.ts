import type { Server } from 'node:http';
import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The API tests must not call the real job sources or Groq.
const runScout = vi.hoisted(() => vi.fn());
vi.mock('../../src/run-scout.ts', () => ({ runScout }));
vi.mock('../../src/ai/groq.ts', () => ({ groqFromEnv: () => null }));

import { app } from '../../src/api/app.ts';
import type { JobView } from '../../src/api/jobs.ts';
import { db } from '../../src/db.ts';

let server: Server;
let base: string;

const send = async (method: string, path: string, body?: unknown) => {
  const response = await fetch(base + path, {
    method,
    ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
};
const jobs = async () => (await send('GET', '/api/jobs')).body as JobView[];

interface JobInput {
  title: string;
  skills?: string[];
  status?: 'pending' | 'done';
  location?: string;
  isInternship?: boolean;
  lastSeenAt?: Date;
}
let count = 0;
async function addJob({ title, skills = [], status = 'done', location = 'Riga', isInternship = true, lastSeenAt = new Date() }: JobInput) {
  const id = String(++count);
  const job = await db.job.create({
    data: {
      source: 'greenhouse',
      externalId: id,
      url: `https://example.com/${id}`,
      title,
      location,
      description: 'x',
      fingerprint: id,
      lastSeenAt,
      company: { create: { name: `Company ${id}`, nameKey: id } },
      extraction: {
        create: { textHash: id, status, skills, isInternship: status === 'done' ? isInternship : null },
      },
    },
  });
  return job.id;
}

const profile = { name: 'Ana', skills: ['Python', 'Git'], places: ['riga', 'europe'] };

beforeAll(async () => {
  const [row] = await db.$queryRaw<{ name: string }[]>`select current_database()::text as name`;
  if (!row?.name.endsWith('_api_test')) throw new Error('Refusing to run outside the test database');
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
beforeEach(async () => {
  await db.userJob.deleteMany();
  await db.user.deleteMany();
  await db.job.deleteMany();
  await db.extraction.deleteMany();
  await db.company.deleteMany();
  await db.scoutRun.deleteMany();
});
afterAll(async () => {
  server.close();
  await db.$disconnect();
});

describe('profile', () => {
  it('is empty at first, then saved and changed', async () => {
    expect((await send('GET', '/api/me')).body).toBeNull();
    expect(await jobs()).toEqual([]);
    expect((await send('PUT', '/api/me', profile)).status).toBe(200);
    await send('PUT', '/api/me', { ...profile, skills: ['Python', 'Python', 'SQL'] });
    expect((await send('GET', '/api/me')).body).toEqual({ ...profile, skills: ['Python', 'SQL'] });
    expect(await db.user.count()).toBe(1);
  });

  it.each([
    [{ ...profile, skills: ['Wizardry'] }],
    [{ ...profile, places: ['mars'] }],
    [{ ...profile, name: 'x'.repeat(61) }],
    [{ ...profile, plan: 'pro' }],
    [{}],
  ])('rejects %j', async (body) => expect((await send('PUT', '/api/me', body)).status).toBe(400));
});

describe('jobs', () => {
  beforeEach(() => send('PUT', '/api/me', profile));

  it('scores jobs, best first, with tips for missing skills', async () => {
    await addJob({ title: 'Half', skills: ['Python', 'SQL'] });
    await addJob({ title: 'Full', skills: ['Python', 'Git'] });
    await addJob({ title: 'No skills' });
    await addJob({ title: 'Waiting', status: 'pending' });
    const list = await jobs();
    expect(list.map(({ title, score, reading }) => [title, score, reading])).toEqual([
      ['Full', 100, 'scored'],
      ['Half', 50, 'scored'],
      ['No skills', null, 'no_skills'],
      ['Waiting', null, 'waiting'],
    ]);
    expect(list[1]).toMatchObject({ have: ['Python'], gaps: [{ name: 'SQL' }] });
    expect(list[1]?.gaps[0]?.tip).not.toBe('');
  });

  it('raises the score after a skill is learned', async () => {
    await addJob({ title: 'Half', skills: ['Python', 'SQL'] });
    await send('PUT', '/api/me', { ...profile, skills: [...profile.skills, 'SQL'] });
    expect((await jobs())[0]?.score).toBe(100);
  });

  it('leaves out far places, old jobs and jobs that are not internships', async () => {
    await addJob({ title: 'US', location: 'New York, NY' });
    await addJob({ title: 'Old', lastSeenAt: new Date(Date.now() - 15 * 86_400_000) });
    await addJob({ title: 'Regular job', isInternship: false });
    await addJob({ title: 'Unclear', location: 'In-Office' });
    expect((await jobs()).map(({ title }) => title)).toEqual(['Unclear']);
  });

  it('tracks, moves, removes and hides a job', async () => {
    const id = await addJob({ title: 'Intern' });
    await send('PUT', `/api/jobs/${id}`, { stage: 'saved' });
    expect((await jobs())[0]).toMatchObject({ stage: 'saved', hidden: false });
    await send('PUT', `/api/jobs/${id}`, { hidden: true });
    expect((await jobs())[0]).toMatchObject({ stage: 'saved', hidden: true });
    await send('PUT', `/api/jobs/${id}`, { stage: null, hidden: false });
    expect((await jobs())[0]).toMatchObject({ stage: null, hidden: false });
  });

  it('keeps a tracked job in the tracker after it closes', async () => {
    const id = await addJob({ title: 'Closed', lastSeenAt: new Date(0) });
    await send('PUT', `/api/jobs/${id}`, { stage: 'applied' });
    expect(await jobs()).toMatchObject([{ title: 'Closed', onRadar: false, stage: 'applied' }]);
  });

  it("never shows another user's choices", async () => {
    const id = await addJob({ title: 'Intern' });
    const other = await db.user.create({ data: { name: 'Other' } });
    await db.userJob.create({ data: { userId: other.id, jobId: id, stage: 'offer', hidden: true } });
    expect((await jobs())[0]).toMatchObject({ stage: null, hidden: false });
  });

  it('rejects bad changes', async () => {
    const id = await addJob({ title: 'Intern' });
    expect((await send('PUT', `/api/jobs/${id}`, { stage: 'hired' })).status).toBe(400);
    expect((await send('PUT', `/api/jobs/${id}`, {})).status).toBe(400);
    expect((await send('PUT', '/api/jobs/abc', { hidden: true })).status).toBe(400);
    expect((await send('PUT', '/api/jobs/999999', { hidden: true })).status).toBe(404);
  });
});

describe('scout', () => {
  it('reports real progress and runs only once at a time', async () => {
    let finish = () => {};
    runScout.mockImplementation(async (onSource) => {
      onSource('lever', 'done', { source: 'Lever', internships: 57, errors: ['one board failed'] });
      await new Promise<void>((resolve) => (finish = resolve));
      return { runId: 1, status: 'partial', summaries: [] };
    });
    expect((await send('GET', '/api/scout')).body.phase).toBe('idle');
    expect((await send('POST', '/api/scout', {})).status).toBe(202);
    await send('POST', '/api/scout', {});
    const { body } = await send('GET', '/api/scout');
    expect(body.phase).toBe('fetching');
    expect(body.sources).toContainEqual({ id: 'lever', name: 'Lever', state: 'done', internships: 57, problems: 1 });
    finish();
    await vi.waitFor(async () => expect((await send('GET', '/api/scout')).body.phase).toBe('done'));
    expect(runScout).toHaveBeenCalledTimes(1);
  });
});

describe('protection', () => {
  it('refuses other host names', async () => {
    const status = await new Promise((resolve, reject) => {
      httpRequest(`${base}/api/me`, { headers: { host: 'evil.example' } }, (response) => {
        response.resume();
        resolve(response.statusCode);
      }).on('error', reject).end();
    });
    expect(status).toBe(403);
  });

  it('refuses requests that another website could send', async () => {
    const response = await fetch(`${base}/api/scout`, { method: 'POST', body: 'x' });
    expect(response.status).toBe(415);
  });

  it('answers broken JSON and unknown paths without details', async () => {
    const broken = await fetch(`${base}/api/me`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    expect([broken.status, await broken.json()]).toEqual([400, { error: 'Invalid request' }]);
    expect((await send('GET', '/api/nothing')).status).toBe(404);
  });
});
