import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, vi } from 'vitest';
import { app } from '../../src/api/app.ts';
import type { JobView } from '../../src/api/jobs.ts';
import { db } from '../../src/db.ts';
import { sendEmail } from '../../src/email.ts';

export const ORIGIN = 'http://localhost:5173';
export const PASSWORD = 'correct horse battery';
export const profile = { name: 'Ana', skills: ['Python', 'Git'], places: ['riga', 'europe'], roles: [], hours: [] };

let server: Server;
export let base = '';

export async function startApi() {
  const [row] = await db.$queryRaw<{ name: string }[]>`select current_database()::text as name`;
  if (!row?.name.endsWith('_api_test')) throw new Error('Refusing to run outside the test database');
  await deleteJobs();
  await db.user.deleteMany();
  await db.verification.deleteMany();
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

export async function stopApi() {
  server.close();
  await db.$disconnect();
}

export async function deleteJobs() {
  await db.userJob.deleteMany();
  await db.job.deleteMany();
  await db.extraction.deleteMany();
  await db.company.deleteMany();
  await db.scoutRun.deleteMany();
  await db.dailyRun.deleteMany();
}

export async function send(method: string, path: string, body?: unknown, cookie = '') {
  const response = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: {
      origin: ORIGIN,
      ...(cookie && { cookie }),
      ...(body !== undefined && { 'content-type': 'application/json' }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return {
    status: response.status,
    // Each test knows what it asked for.
    body: (text && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text) as any,
    cookie: response.headers.getSetCookie().map((line) => line.split(';')[0]).join('; '),
  };
}

export const lastEmailTo = (to: string) => vi.mocked(sendEmail).mock.calls.findLast(([email]) => email.to === to)?.[0];

/** The path of the first link to our own app in the last email to this address. */
export function linkFor(email: string): string {
  const url = lastEmailTo(email)?.text.match(/http:\/\/localhost:5173(\S+)/)?.[1];
  if (!url) throw new Error(`No link was sent to ${email}`);
  return url;
}

export interface TestUser {
  id: number;
  email: string;
  cookie: string;
  get: (path: string) => ReturnType<typeof send>;
  put: (path: string, body: unknown) => ReturnType<typeof send>;
  post: (path: string, body: unknown) => ReturnType<typeof send>;
  jobs: () => Promise<JobView[]>;
}

/** Creates an account like a real visitor: sign up, then open the link from the email. */
export async function newUser(email: string): Promise<TestUser> {
  const signUp = await send('POST', '/api/auth/sign-up/email', { name: '', email, password: PASSWORD });
  expect(signUp.status).toBe(200);
  const { cookie } = await send('GET', linkFor(email));
  expect(cookie).toContain('session_token');
  const { id } = await db.user.findUniqueOrThrow({ where: { email } });
  return {
    id,
    email,
    cookie,
    get: (path) => send('GET', path, undefined, cookie),
    put: (path, body) => send('PUT', path, body, cookie),
    post: (path, body) => send('POST', path, body, cookie),
    jobs: async () => (await send('GET', '/api/jobs', undefined, cookie)).body as JobView[],
  };
}

interface JobInput {
  title: string;
  skills?: string[];
  otherSkills?: string[];
  description?: string;
  status?: 'pending' | 'done';
  location?: string;
  isInternship?: boolean;
  firstSeenAt?: Date;
  lastSeenAt?: Date;
}
let count = 0;
export async function addJob(input: JobInput) {
  const { title, skills = [], otherSkills = [], description = 'x', status = 'done', location = 'Riga', isInternship = true } = input;
  const id = String(++count);
  const job = await db.job.create({
    data: {
      source: 'greenhouse',
      externalId: id,
      url: `https://example.com/${id}`,
      title,
      location,
      description,
      fingerprint: id,
      firstSeenAt: input.firstSeenAt ?? new Date(),
      lastSeenAt: input.lastSeenAt ?? new Date(),
      company: { create: { name: `Company ${id}`, nameKey: id } },
      extraction: {
        create: { textHash: id, status, skills, otherSkills, isInternship: status === 'done' ? isInternship : null },
      },
    },
  });
  return job.id;
}
