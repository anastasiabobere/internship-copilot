import { db } from '../db.ts';
import type { User } from '../generated/prisma/client.ts';

/** Everything we store about this user, except the password hash and session codes. */
export async function exportFor(user: User) {
  const [jobs, sessions] = await Promise.all([
    db.userJob.findMany({
      where: { userId: user.id },
      include: { job: { include: { company: true } } },
      orderBy: { updatedAt: 'desc' },
    }),
    db.session.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } }),
  ]);
  const { name, email, emailVerified, createdAt, skills, roles, hours, places, plan, emailAlerts, pausedAt, lastAlertDay } =
    user;
  return {
    exportedAt: new Date(),
    account: {
      name, email, emailVerified, createdAt, skills, roles, hours, places, plan, emailAlerts, pausedAt, lastAlertDay,
    },
    jobs: jobs.map(({ job, stage, hidden, alertedAt, updatedAt }) => ({
      title: job.title,
      company: job.company.name,
      url: job.url,
      stage,
      hidden,
      alertedAt,
      updatedAt,
    })),
    signedInBrowsers: sessions.map(({ createdAt, expiresAt, ipAddress, userAgent }) => ({
      createdAt,
      expiresAt,
      ipAddress,
      userAgent,
    })),
  };
}
