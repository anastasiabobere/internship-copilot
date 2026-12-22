import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendAlerts } from '../../src/alerts.ts';
import { claimDailyRun, dailyRun } from '../../src/daily.ts';
import { db } from '../../src/db.ts';
import { sendEmail } from '../../src/email.ts';
import { runScout } from '../../src/run-scout.ts';
import {
  addJob, deleteJobs, lastEmailTo, newUser, profile, send, startApi, stopApi, type TestUser,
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
  await db.user.updateMany({ data: { lastAlertDay: null } });
  await ana.put('/api/me', { ...profile, emailAlerts: true, paused: false });
  await ben.put('/api/me', { ...profile, skills: ['Java'], emailAlerts: true, paused: false });
  vi.mocked(sendEmail).mockReset().mockResolvedValue();
});
afterAll(stopApi);

const strong = () => addJob({ title: 'Strong\n match', skills: ['Python', 'Git'] });

describe('email alerts', () => {
  it('go only to users with new strong matches', async () => {
    await strong();
    await addJob({ title: 'Weak', skills: ['Python', 'SQL'] });
    expect(await sendAlerts('2026-12-23')).toEqual({ sent: 1, failed: 0 });
    const email = lastEmailTo('ana@example.com')!;
    expect(email.subject).toBe('1 new strong match');
    expect(email.text).toContain('100%  Strong match');
    expect(email.text).not.toContain('Weak');
    expect(lastEmailTo('ben@example.com')).toBeUndefined();
  });

  it('come at most once a day, and never twice for one match', async () => {
    await strong();
    await sendAlerts('2026-12-23');
    await strong();
    expect((await sendAlerts('2026-12-23')).sent).toBe(0);
    expect((await sendAlerts('2026-12-24')).sent).toBe(1);
    expect(lastEmailTo('ana@example.com')?.subject).toBe('1 new strong match');
    expect((await sendAlerts('2026-12-25')).sent).toBe(0);
  });

  it('are not sent twice by two runs at the same moment', async () => {
    await strong();
    const results = await Promise.all([sendAlerts('2026-12-23'), sendAlerts('2026-12-23')]);
    expect(results.reduce((sum, { sent }) => sum + sent, 0)).toBe(1);
  });

  it('are off by default, while paused, and for saved or hidden jobs', async () => {
    expect((await db.user.create({ data: { name: '', email: 'c@example.com' } })).emailAlerts).toBe(false);
    const id = await strong();
    await ana.put('/api/me', { paused: true });
    expect((await sendAlerts('2026-12-23')).sent).toBe(0);
    await ana.put('/api/me', { paused: false });
    await ana.put(`/api/jobs/${id}`, { hidden: true });
    expect((await sendAlerts('2026-12-23')).sent).toBe(0);
    await ana.put(`/api/jobs/${id}`, { hidden: false, stage: 'saved' });
    expect((await sendAlerts('2026-12-23')).sent).toBe(0);
  });

  it('are tried again if sending failed', async () => {
    await strong();
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error('offline'));
    expect(await sendAlerts('2026-12-23')).toEqual({ sent: 0, failed: 1 });
    expect(await sendAlerts('2026-12-23')).toEqual({ sent: 1, failed: 0 });
  });

  it('stop with the unsubscribe link, only for that user, and only by POST', async () => {
    await strong();
    await sendAlerts('2026-12-23');
    const { text, headers } = lastEmailTo('ana@example.com')!;
    const path = headers!['List-Unsubscribe']!.match(/<http:\/\/localhost:5173(.+)>/)![1]!;
    expect(text).toContain(`/unsubscribe?id=${path.split('/').at(-1)}`);
    await send('GET', path);
    expect((await ana.get('/api/me')).body.emailAlerts).toBe(true);
    expect((await send('POST', path)).status).toBe(200);
    expect((await ana.get('/api/me')).body.emailAlerts).toBe(false);
    expect((await ben.get('/api/me')).body.emailAlerts).toBe(true);
    expect((await send('POST', '/api/unsubscribe/not-an-id')).status).toBe(200);
  });
});

describe('daily run', () => {
  const at = (time: string) => new Date(`2026-12-23T${time}Z`); // Riga is two hours ahead in winter.

  it('is due from 7:00 in Riga, once a day', async () => {
    expect(await claimDailyRun(at('04:59:59'))).toBeNull();
    expect(await claimDailyRun(at('05:00:00'))).toBe('2026-12-23');
    expect(await claimDailyRun(at('05:01:00'))).toBeNull();
  });

  it('tries an unfinished run again after an hour, but not a finished one', async () => {
    await claimDailyRun(at('05:00:00'));
    expect(await claimDailyRun(at('06:00:01'))).toBe('2026-12-23');
    await db.dailyRun.updateMany({ data: { finishedAt: at('06:10:00') } });
    expect(await claimDailyRun(at('12:00:00'))).toBeNull();
    expect(await claimDailyRun(new Date('2026-12-24T05:00:00Z'))).toBe('2026-12-24');
  });

  it('scouts, then sends the emails, then counts as finished', async () => {
    vi.mocked(runScout).mockImplementation(async () => {
      await strong();
      return { runId: 1, status: 'success', summaries: [] };
    });
    await dailyRun(at('09:00:00'));
    await dailyRun(at('11:00:00'));
    expect(runScout).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect((await db.dailyRun.findFirstOrThrow()).finishedAt).not.toBeNull();
  });
});
