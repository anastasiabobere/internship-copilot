import { type JobView, jobsFor } from './api/jobs.ts';
import { db } from './db.ts';
import { type Email, sendEmail } from './email.ts';
import { APP_URL } from './env.ts';
import type { User } from './generated/prisma/client.ts';
import { errorMessage } from './http.ts';
import { canUse } from './plan.ts';

const STRONG_MATCH = 75;
const MAX_IN_EMAIL = 10;

/** Ad titles are untrusted text, so keep each on one line. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function alertEmail(user: Pick<User, 'email' | 'unsubscribeId'>, matches: JobView[]): Email {
  const shown = matches.slice(0, MAX_IN_EMAIL);
  const list = shown.map(
    ({ score, title, company, location, url }) =>
      `${score}%  ${oneLine(title)}\n${oneLine(company)}${location ? `, ${oneLine(location)}` : ''}\n${url}`,
  );
  const more = matches.length - shown.length;
  if (more > 0) list.push(`And ${more} more on your radar.`);
  return {
    to: user.email,
    subject: matches.length === 1 ? '1 new strong match' : `${matches.length} new strong matches`,
    text: `Your scout found internships that fit your skills:

${list.join('\n\n')}

Open your radar: ${APP_URL}

You get this email because you switched on alerts.
Stop these emails: ${APP_URL}/unsubscribe?id=${user.unsubscribeId}`,
    // Lets email apps show their own "Unsubscribe" button.
    headers: {
      'List-Unsubscribe': `<${APP_URL}/api/unsubscribe/${user.unsubscribeId}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

/** Strong matches that this user has not saved, hidden or been told about yet. */
async function newMatches(user: User): Promise<JobView[]> {
  const known = await db.userJob.findMany({
    where: { userId: user.id, alertedAt: { not: null } },
    select: { jobId: true },
  });
  const alerted = new Set(known.map(({ jobId }) => jobId));
  return (await jobsFor(user)).filter(
    (job) =>
      job.onRadar && !job.hidden && !job.stage && (job.score ?? 0) >= STRONG_MATCH && !alerted.has(job.id),
  );
}

async function alertUser(user: User, day: string): Promise<boolean> {
  const matches = await newMatches(user);
  if (matches.length === 0) return false;

  // Reserve today first, so two runs can never send two emails.
  const { count } = await db.user.updateMany({
    where: { id: user.id, emailAlerts: true, OR: [{ lastAlertDay: null }, { lastAlertDay: { not: day } }] },
    data: { lastAlertDay: day },
  });
  if (count === 0) return false;

  try {
    await sendEmail(alertEmail(user, matches));
  } catch (error) {
    await db.user.updateMany({ where: { id: user.id }, data: { lastAlertDay: user.lastAlertDay } });
    throw error;
  }
  const alertedAt = new Date();
  await db.$transaction(
    matches.map(({ id: jobId }) =>
      db.userJob.upsert({
        where: { userId_jobId: { userId: user.id, jobId } },
        create: { userId: user.id, jobId, alertedAt },
        update: { alertedAt },
      }),
    ),
  );
  return true;
}

/** Sends at most one email per user and day. Returns how many were sent and how many failed. */
export async function sendAlerts(day: string): Promise<{ sent: number; failed: number }> {
  const users = await db.user.findMany({
    where: { emailAlerts: true, emailVerified: true, pausedAt: null },
  });
  const result = { sent: 0, failed: 0 };
  for (const user of users) {
    if (!canUse(user, 'emailAlerts')) continue;
    try {
      if (await alertUser(user, day)) result.sent++;
    } catch (error) {
      // One failed email must not stop the others. No address in the log.
      console.error(`Alert for user ${user.id} failed: ${errorMessage(error)}`);
      result.failed++;
    }
  }
  return result;
}
