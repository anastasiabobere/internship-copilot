import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { z } from 'zod';
import { skills } from '../config/skills.ts';
import { db } from '../db.ts';
import { errorMessage } from '../http.ts';
import { jobsFor } from './jobs.ts';
import { scoutProgress, startScout } from './scout-state.ts';

const skillNames = skills.map(({ name }) => name);

const profileSchema = z.strictObject({
  name: z.string().trim().max(60),
  skills: z.array(z.enum(skillNames)).max(skillNames.length),
  places: z.array(z.enum(['riga', 'remote', 'europe'])).max(3),
});

const jobChangeSchema = z
  .strictObject({
    stage: z.enum(['saved', 'applied', 'interview', 'offer']).nullable().optional(),
    hidden: z.boolean().optional(),
  })
  .refine((change) => Object.keys(change).length > 0, 'Nothing to change');

const idSchema = z.coerce.number().int().positive().max(2_147_483_647);

/** The one local demo user. In stage 4 this becomes the signed-in user. */
const currentUser = () => db.user.findFirst({ orderBy: { id: 'asc' } });

/**
 * There is no sign-in yet, so only this computer may use the API. Checking the host name and
 * asking for JSON stops other websites from using it through the browser.
 */
const localOnly: RequestHandler = (request, response, next) => {
  if (!['localhost', '127.0.0.1'].includes(request.hostname)) {
    response.status(403).json({ error: 'Only available on this computer' });
  } else if (request.method !== 'GET' && !request.is('application/json')) {
    response.status(415).json({ error: 'Send JSON' });
  } else next();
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
app.use(localOnly, express.json({ limit: '20kb' }));

app.get('/api/skills', (_request, response) => {
  response.json(skillNames);
});

app.get('/api/me', async (_request, response) => {
  const user = await currentUser();
  response.json(user && { name: user.name, skills: user.skills, places: user.places });
});

app.put('/api/me', async (request, response) => {
  const input = profileSchema.parse(request.body);
  const profile = { ...input, skills: [...new Set(input.skills)], places: [...new Set(input.places)] };
  const user = await currentUser();
  if (user) await db.user.update({ where: { id: user.id }, data: profile });
  else await db.user.create({ data: profile });
  response.json(profile);
});

app.get('/api/jobs', async (_request, response) => {
  const user = await currentUser();
  response.json(user ? await jobsFor(user) : []);
});

app.put('/api/jobs/:id', async (request, response) => {
  const jobId = idSchema.parse(request.params.id);
  const change = jobChangeSchema.parse(request.body);
  const user = await currentUser();
  if (!user || !(await db.job.findUnique({ where: { id: jobId } }))) {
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
  response.json({ ...scoutProgress(), lastCheck: last?.finishedAt ?? null });
});

app.post('/api/scout', (_request, response) => {
  response.status(202).json(startScout());
});

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found' });
});
app.use(onError);
