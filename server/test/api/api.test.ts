import { request as httpRequest } from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../src/db.ts';
import { runScout } from '../../src/run-scout.ts';
import { addJob, base, deleteJobs, newUser, profile, startApi, stopApi, type TestUser } from './helpers.ts';

let ana: TestUser;

beforeAll(async () => {
  await startApi();
  ana = await newUser('ana@example.com');
});
beforeEach(async () => {
  await deleteJobs();
  await ana.put('/api/me', { ...profile, emailAlerts: false, paused: false });
});
afterAll(stopApi);

describe('profile', () => {
  it('is saved and changed, also one field at a time', async () => {
    await ana.put('/api/me', { skills: ['Python', 'Python', 'SQL'] });
    expect((await ana.get('/api/me')).body).toEqual({
      ...profile,
      skills: ['Python', 'SQL'],
      email: 'ana@example.com',
      plan: 'free',
      emailAlerts: false,
      paused: false,
    });
  });

  it.each([
    [{ skills: ['x'.repeat(61)] }],
    [{ skills: ['  '] }],
    [{ skills: ['!!!'] }],
    [{ skills: Array.from({ length: 201 }, (_, i) => `Skill ${i}`) }],
    [{ roles: ['wizard'] }],
    [{ hours: ['never'] }],
    [{ places: ['mars'] }],
    [{ name: 'x'.repeat(61) }],
    [{ plan: 'pro' }],
    [{ email: 'other@example.com' }],
    [{ emailVerified: true }],
    [{}],
  ])('rejects %j', async (body) => expect((await ana.put('/api/me', body)).status).toBe(400));
});

it('keeps own skills, with official names for known ones and no repeats', async () => {
  const { body } = await ana.put('/api/me', { skills: ['js', 'JavaScript', ' Bee  keeping ', 'bee keeping'] });
  expect(body.skills).toEqual(['JavaScript', 'bee keeping']);
});

it('offers every choice for the setup screen', async () => {
  const { body } = await ana.get('/api/options');
  expect(body.roles).toContainEqual(expect.objectContaining({ id: 'finance', name: 'Finance' }));
  expect(body.places.map(({ id }: { id: string }) => id)).toEqual(expect.arrayContaining(['riga', 'remote', 'latvia']));
  expect(body.skillGroups.at(-1).name).toBe('Languages');
});

describe('jobs', () => {
  it('counts required skills outside our list', async () => {
    await addJob({ title: 'Web', skills: ['Python'], otherSkills: ['Webflow'] });
    expect((await ana.jobs())[0]).toMatchObject({ score: 50, reading: 'scored', gaps: [{ name: 'Webflow' }] });
    await ana.put('/api/me', { skills: ['Python', 'webflow'] });
    expect((await ana.jobs())[0]).toMatchObject({ score: 100, have: ['Python', 'Webflow'], gaps: [] });
  });

  it('keeps to the chosen roles, hours and countries', async () => {
    await addJob({ title: 'Finance Intern', location: 'Berlin', description: 'Teilzeit' });
    await addJob({ title: 'Tax Intern', location: 'Berlin' });
    await addJob({ title: 'Audit Intern', location: 'Paris' });
    await addJob({ title: 'Software Intern', location: 'Berlin' });
    const titles = async () => (await ana.jobs()).map(({ title }) => title);
    await ana.put('/api/me', { roles: ['finance'], places: ['germany'] });
    expect(await titles()).toEqual(['Finance Intern', 'Tax Intern']);
    await ana.put('/api/me', { hours: ['full'] });
    expect(await titles()).toEqual(['Tax Intern']); // It does not state its hours, so it stays.
  });

  it('scores jobs, best first, with tips for missing skills', async () => {
    await addJob({ title: 'Half', skills: ['Python', 'SQL'] });
    await addJob({ title: 'Full', skills: ['Python', 'Git'] });
    await addJob({ title: 'No skills' });
    await addJob({ title: 'Waiting', status: 'pending' });
    const list = await ana.jobs();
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
    await ana.put('/api/me', { skills: [...profile.skills, 'SQL'] });
    expect((await ana.jobs())[0]?.score).toBe(100);
  });

  it('leaves out far places, old jobs and jobs that are not internships', async () => {
    await addJob({ title: 'US', location: 'New York, NY' });
    await addJob({ title: 'Old', lastSeenAt: new Date(Date.now() - 15 * 86_400_000) });
    await addJob({ title: 'Regular job', isInternship: false });
    await addJob({ title: 'Unclear', location: 'In-Office' });
    expect((await ana.jobs()).map(({ title }) => title)).toEqual(['Unclear']);
  });

  it('tracks, moves, removes and hides a job', async () => {
    const id = await addJob({ title: 'Intern' });
    await ana.put(`/api/jobs/${id}`, { stage: 'saved' });
    expect((await ana.jobs())[0]).toMatchObject({ stage: 'saved', hidden: false });
    await ana.put(`/api/jobs/${id}`, { hidden: true });
    expect((await ana.jobs())[0]).toMatchObject({ stage: 'saved', hidden: true });
    await ana.put(`/api/jobs/${id}`, { stage: null, hidden: false });
    expect((await ana.jobs())[0]).toMatchObject({ stage: null, hidden: false });
  });

  it('keeps a tracked job in the tracker after it closes', async () => {
    const id = await addJob({ title: 'Closed', lastSeenAt: new Date(0) });
    await ana.put(`/api/jobs/${id}`, { stage: 'applied' });
    expect(await ana.jobs()).toMatchObject([{ title: 'Closed', onRadar: false, stage: 'applied' }]);
  });

  it('brings nothing new while the scout is paused', async () => {
    await addJob({ title: 'Before', firstSeenAt: new Date(Date.now() - 60_000) });
    await ana.put('/api/me', { paused: true });
    await addJob({ title: 'After', firstSeenAt: new Date(Date.now() + 60_000) });
    expect((await ana.jobs()).map(({ title }) => title)).toEqual(['Before']);
    await ana.put('/api/me', { paused: false });
    expect(await ana.jobs()).toHaveLength(2);
  });

  it('rejects bad changes', async () => {
    const id = await addJob({ title: 'Intern' });
    expect((await ana.put(`/api/jobs/${id}`, { stage: 'hired' })).status).toBe(400);
    expect((await ana.put(`/api/jobs/${id}`, { hidden: true, userId: 1 })).status).toBe(400);
    expect((await ana.put(`/api/jobs/${id}`, {})).status).toBe(400);
    expect((await ana.put('/api/jobs/abc', { hidden: true })).status).toBe(400);
    expect((await ana.put('/api/jobs/999999', { hidden: true })).status).toBe(404);
  });
});

describe('scout', () => {
  it('reports real progress, runs once at a time and then rests', async () => {
    let finish = () => {};
    vi.mocked(runScout).mockImplementation(async (onSource) => {
      onSource?.('lever', 'done', { source: 'Lever', internships: 57, errors: ['one board failed'] } as never);
      await new Promise<void>((resolve) => (finish = resolve));
      return { runId: 1, status: 'partial', summaries: [] };
    });
    expect((await ana.get('/api/scout')).body.phase).toBe('idle');
    expect((await ana.post('/api/scout', {})).status).toBe(202);
    await ana.post('/api/scout', {});
    const { body } = await ana.get('/api/scout');
    expect(body.phase).toBe('fetching');
    expect(body.sources).toContainEqual({ id: 'lever', name: 'Lever', state: 'done', internships: 57, problems: 1 });
    finish();
    await vi.waitFor(async () => expect((await ana.get('/api/scout')).body.phase).toBe('done'));
    await ana.post('/api/scout', {});
    expect(runScout).toHaveBeenCalledTimes(1);
    const again = (await ana.get('/api/scout')).body.checkAgainAt;
    expect(Date.parse(again)).toBeGreaterThan(Date.now() + 14 * 60_000);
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
    const response = await fetch(`${base}/api/scout`, {
      method: 'POST',
      headers: { cookie: ana.cookie },
      body: 'x',
    });
    expect(response.status).toBe(415);
  });

  it('answers broken JSON and unknown paths without details', async () => {
    const broken = await fetch(`${base}/api/me`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie: ana.cookie },
      body: '{',
    });
    expect([broken.status, await broken.json()]).toEqual([400, { error: 'Invalid request' }]);
    expect((await ana.get('/api/nothing')).status).toBe(404);
  });
});
