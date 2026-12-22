import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db.ts';
import {
  addJob, deleteJobs, lastEmailTo, linkFor, newUser, PASSWORD, profile, send, startApi, stopApi, type TestUser,
} from './helpers.ts';

let ana: TestUser;
let ben: TestUser;

beforeAll(async () => {
  await startApi();
  ana = await newUser('ana@example.com');
  ben = await newUser('ben@example.com');
});
beforeEach(async () => {
  await deleteJobs();
  await ana.put('/api/me', profile);
  await ben.put('/api/me', { name: 'Ben', skills: ['SQL'], places: ['remote'] });
});
afterAll(stopApi);

const signIn = (email: string, password: string) => send('POST', '/api/auth/sign-in/email', { email, password });

describe('without signing in', () => {
  it.each([
    ['GET', '/api/me'], ['PUT', '/api/me'], ['GET', '/api/me/export'], ['GET', '/api/jobs'],
    ['PUT', '/api/jobs/1'], ['GET', '/api/scout'], ['POST', '/api/scout'], ['GET', '/api/options'],
  ])('%s %s is refused', async (method, path) => {
    const body = method === 'GET' ? undefined : {};
    expect((await send(method, path, body)).status).toBe(401);
    expect((await send(method, path, body, 'better-auth.session_token=made-up.signature')).status).toBe(401);
  });
});

describe('two users', () => {
  it("cannot read each other's profile", async () => {
    expect((await ana.get('/api/me')).body).toMatchObject({ name: 'Ana', email: 'ana@example.com' });
    expect((await ben.get('/api/me')).body).toMatchObject({ name: 'Ben', email: 'ben@example.com' });
  });

  it("cannot change each other's profile", async () => {
    await ben.put('/api/me', { skills: ['Java'], paused: true });
    expect((await ana.get('/api/me')).body).toMatchObject({ skills: profile.skills, paused: false });
    // A user ID in the request is refused, not used.
    expect((await ben.put('/api/me', { id: ana.id, name: 'Hacked' })).status).toBe(400);
    expect((await ana.get('/api/me')).body.name).toBe('Ana');
    await ben.put('/api/me', { paused: false });
  });

  it("cannot see or change each other's tracker and hidden jobs", async () => {
    const id = await addJob({ title: 'Remote intern', location: 'Remote - Europe', skills: ['SQL'] });
    await ana.put(`/api/jobs/${id}`, { stage: 'interview' });
    expect((await ben.jobs())[0]).toMatchObject({ id, stage: null, hidden: false });

    await ben.put(`/api/jobs/${id}`, { stage: 'saved', hidden: true });
    expect((await ana.jobs())[0]).toMatchObject({ id, stage: 'interview', hidden: false });
    expect((await ben.jobs())[0]).toMatchObject({ id, stage: 'saved', hidden: true });
  });

  it("cannot see a closed job that only the other user tracks", async () => {
    const id = await addJob({ title: 'Closed', lastSeenAt: new Date(0) });
    await ana.put(`/api/jobs/${id}`, { stage: 'applied' });
    expect(await ana.jobs()).toHaveLength(1);
    expect(await ben.jobs()).toHaveLength(0);
  });

  it('export only their own data, without secrets', async () => {
    const id = await addJob({ title: 'Secret plan' });
    await ana.put(`/api/jobs/${id}`, { stage: 'applied' });
    const mine = (await ana.get('/api/me/export')).body;
    expect(mine.account.email).toBe('ana@example.com');
    expect(mine.jobs).toMatchObject([{ title: 'Secret plan', stage: 'applied' }]);
    const text = JSON.stringify(mine);
    const { password } = await db.account.findFirstOrThrow({ where: { userId: ana.id } });
    const { token } = await db.session.findFirstOrThrow({ where: { userId: ana.id } });
    for (const secret of [password!, token, 'ben@example.com']) expect(text).not.toContain(secret);

    const other = (await ben.get('/api/me/export')).body;
    expect(other.jobs).toEqual([]);
    expect(JSON.stringify(other)).not.toContain('ana@example.com');
  });
});

describe('account', () => {
  it('does not reveal that an address already has an account', async () => {
    const body = { name: '', password: PASSWORD };
    const known = await send('POST', '/api/auth/sign-up/email', { ...body, email: 'ana@example.com' });
    const unknown = await send('POST', '/api/auth/sign-up/email', { ...body, email: 'new@example.com' });
    expect([known.status, unknown.status]).toEqual([200, 200]);
    expect(Object.keys(known.body.user).sort()).toEqual(Object.keys(unknown.body.user).sort());
    expect(known.cookie + unknown.cookie).toBe('');
    // The new address is not confirmed, so signing in is refused.
    expect((await signIn('new@example.com', PASSWORD)).status).toBe(403);
  });

  it('stores only a hash of the password', async () => {
    const { password } = await db.account.findFirstOrThrow({ where: { userId: ana.id } });
    expect(password).not.toContain(PASSWORD);
    expect(password!.length).toBeGreaterThan(60);
  });

  it('sets a new password once and signs out other browsers', async () => {
    const asked = await send('POST', '/api/auth/request-password-reset', {
      email: ben.email,
      redirectTo: '/reset-password',
    });
    expect(asked.status).toBe(200);
    expect(lastEmailTo(ben.email)?.subject).toBe('Choose a new password');
    const token = new URL(linkFor(ben.email), 'http://x').pathname.split('/').at(-1);
    const change = { token, newPassword: 'another long password' };
    expect((await send('POST', '/api/auth/reset-password', change)).status).toBe(200);
    expect((await send('POST', '/api/auth/reset-password', change)).status).toBe(400);
    expect((await ben.get('/api/me')).status).toBe(401);
    expect((await signIn(ben.email, PASSWORD)).status).toBe(401);
    const again = await signIn(ben.email, 'another long password');
    expect(again.status).toBe(200);
    expect((await send('GET', '/api/me', undefined, again.cookie)).body.email).toBe(ben.email);
  });

  it('does not allow profile changes around our own checks', async () => {
    expect((await ana.post('/api/auth/update-user', { name: 'x'.repeat(500) })).status).toBe(404);
    expect((await ana.post('/api/auth/change-email', { newEmail: 'b@example.com' })).status).toBe(404);
  });

  it('is deleted only with the password, and only its own data', async () => {
    const id = await addJob({ title: 'Kept for others' });
    await ana.put(`/api/jobs/${id}`, { stage: 'saved' });
    expect((await ana.post('/api/auth/delete-user', {})).status).toBe(400);
    expect((await ana.post('/api/auth/delete-user', { password: 'wrong password' })).status).toBe(400);
    expect((await ana.get('/api/me')).status).toBe(200);

    expect((await ana.post('/api/auth/delete-user', { password: PASSWORD })).status).toBe(200);
    expect((await ana.get('/api/me')).status).toBe(401);
    const where = { userId: ana.id };
    expect(await db.user.count({ where: { id: ana.id } })).toBe(0);
    expect(await db.userJob.count({ where })).toBe(0);
    expect(await db.session.count({ where })).toBe(0);
    expect(await db.account.count({ where })).toBe(0);
    expect(await db.user.count({ where: { id: ben.id } })).toBe(1);
    expect(await db.job.count()).toBe(1);
  });

  it('limits password guessing', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await signIn('ben@example.com', `guess number ${i}`)).status);
    expect(statuses.at(-1)).toBe(429);
  });
});
