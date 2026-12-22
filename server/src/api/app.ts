import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import express, { type ErrorRequestHandler, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { auth, CLIENT_IP_HEADER } from '../auth.ts';
import { roles } from '../config/roles.ts';
import { skillGroups } from '../config/skills.ts';
import { db } from '../db.ts';
import { APP_URL } from '../env.ts';
import type { User } from '../generated/prisma/client.ts';
import { HOURS } from '../hours.ts';
import { errorMessage } from '../http.ts';
import { places } from '../places.ts';
import { canUse } from '../plan.ts';
import { toSkillName } from '../skills.ts';
import { exportFor } from './export.ts';
import { jobsFor } from './jobs.ts';
import { checkAgainAt, scoutProgress, startScout } from './scout-state.ts';

const notEmpty = (change: object) => Object.keys(change).length > 0;

const oneOf = (ids: string[]) =>
  z.array(z.enum(ids)).max(ids.length).transform((list) => [...new Set(list)]);

/** Users may add skills we do not know. Known ones get their official name, repeats are dropped. */
const skillsSchema = z
  .array(z.string().trim().min(1).max(60).regex(/[\p{L}\p{N}]/u))
  .max(200)
  .transform((list) => {
    const names = list.map((skill) => toSkillName(skill.replace(/\s+/g, ' ')));
    return [...new Map(names.map((name) => [name.toLowerCase(), name])).values()];
  });

const profileSchema = z
  .strictObject({
    name: z.string().trim().max(60),
    skills: skillsSchema,
    roles: oneOf(roles.map(({ id }) => id)),
    hours: oneOf([...HOURS]),
    places: oneOf(places.map(({ id }) => id)),
    emailAlerts: z.boolean(),
    paused: z.boolean(),
  })
  .partial()
  .refine(notEmpty, 'Nothing to change');

const jobChangeSchema = z
  .strictObject({
    stage: z.enum(['saved', 'applied', 'interview', 'offer']).nullable().optional(),
    hidden: z.boolean().optional(),
  })
  .refine(notEmpty, 'Nothing to change');

const idSchema = z.coerce.number().int().positive().max(2_147_483_647);

/** What the browser may know about its own user. */
const publicProfile = (user: User) => ({
  name: user.name,
  email: user.email,
  skills: user.skills,
  roles: user.roles,
  hours: user.hours,
  places: user.places,
  plan: user.plan,
  emailAlerts: user.emailAlerts,
  paused: user.pausedAt !== null,
});

const allowedHosts = new Set([new URL(APP_URL).hostname, 'localhost', '127.0.0.1']);

const knownHost: RequestHandler = (request, response, next) => {
  if (!allowedHosts.has(request.hostname)) {
    response.status(403).json({ error: 'Unknown host' });
    return;
  }
  // Overwrites anything a visitor sent. The sign-in limits count by this address.
  request.headers[CLIENT_IP_HEADER] = request.ip ?? '';
  next();
};

/** Other websites cannot send JSON to us through the browser. */
const jsonOnly: RequestHandler = (request, response, next) => {
  if (request.method !== 'GET' && !request.is('application/json')) {
    response.status(415).json({ error: 'Send JSON' });
  } else next();
};

type UserResponse = Response<unknown, { user: User }>;

/** Every route after this one works only with the signed-in user from the session cookie. */
const signedIn: RequestHandler = async (request, response, next) => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  const user = session && (await db.user.findUnique({ where: { id: Number(session.user.id) } }));
  if (!user) {
    response.status(401).json({ error: 'Please sign in' });
    return;
  }
  response.locals['user'] = user;
  response.set('cache-control', 'no-store');
  next();
};

const onError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof z.ZodError) {
    response.status(400).json({ error: 'Invalid input' });
  } else if (error?.status >= 400 && error.status < 500) {
    response.status(error.status).json({ error: 'Invalid request' });
  } else {
    console.error(errorMessage(error)); // Details stay in the server log.
    response.status(500).json({ error: 'Something went wrong' });
  }
};

export const app = express();
app.disable('x-powered-by');
app.use(knownHost);

// Sign-up, sign-in and passwords. Better Auth reads the request body itself.
app.all('/api/auth/*splat', toNodeHandler(auth));

// Works without signing in, also from the "Unsubscribe" button of an email app. Opening the link
// changes nothing, because email scanners open links too. Only a POST does.
app.post('/api/unsubscribe/:id', async (request, response) => {
  const id = z.uuid().safeParse(request.params.id);
  if (id.success) {
    await db.user.updateMany({ where: { unsubscribeId: id.data }, data: { emailAlerts: false } });
  }
  response.json({ ok: true }); // The same answer for unknown IDs.
});

app.use('/api', jsonOnly, signedIn, express.json({ limit: '20kb' }));

/** Everything the setup screen can offer, so the lists live in one place. */
app.get('/api/options', (_request, response) => {
  response.json({
    roles: roles.map(({ id, name, suggested }) => ({ id, name, suggested })),
    skillGroups,
    places,
  });
});

app.get('/api/me', (_request, response: UserResponse) => {
  response.json(publicProfile(response.locals.user));
});

app.put('/api/me', async (request, response: UserResponse) => {
  const { user } = response.locals;
  const { paused, ...change } = profileSchema.parse(request.body);
  if (change.emailAlerts && !canUse(user, 'emailAlerts')) {
    response.status(403).json({ error: 'Not in your plan' });
    return;
  }
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      ...change,
      // Pausing twice keeps the first moment.
      ...(paused !== undefined && { pausedAt: paused ? (user.pausedAt ?? new Date()) : null }),
    },
  });
  response.json(publicProfile(updated));
});

app.get('/api/me/export', async (_request, response: UserResponse) => {
  response.attachment('internship-copilot-data.json').json(await exportFor(response.locals.user));
});

app.get('/api/jobs', async (_request, response: UserResponse) => {
  response.json(await jobsFor(response.locals.user));
});

app.put('/api/jobs/:id', async (request, response: UserResponse) => {
  const { user } = response.locals;
  const jobId = idSchema.parse(request.params['id']);
  const change = jobChangeSchema.parse(request.body);
  if (!(await db.job.findUnique({ where: { id: jobId } }))) {
    response.status(404).json({ error: 'Not found' });
    return;
  }
  const { stage, hidden } = await db.userJob.upsert({
    where: { userId_jobId: { userId: user.id, jobId } },
    create: { userId: user.id, jobId, ...change },
    update: change,
  });
  response.json({ stage, hidden });
});

app.get('/api/scout', async (_request, response) => {
  const last = await db.scoutRun.findFirst({
    where: { finishedAt: { not: null }, status: { not: 'failed' } },
    orderBy: { finishedAt: 'desc' },
  });
  response.json({
    ...scoutProgress(),
    lastCheck: last?.finishedAt ?? null,
    checkAgainAt: checkAgainAt(),
  });
});

app.post('/api/scout', (_request, response: UserResponse) => {
  if (!canUse(response.locals.user, 'manualCheck')) {
    response.status(403).json({ error: 'Not in your plan' });
    return;
  }
  response.status(202).json(startScout());
});

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found' });
});
app.use(onError);
