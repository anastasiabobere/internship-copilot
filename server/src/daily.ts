import { sendAlerts } from './alerts.ts';
import { scoutAndWait } from './api/scout-state.ts';
import { db } from './db.ts';
import { errorMessage } from './http.ts';
import { DAILY_HOUR, rigaTime } from './riga-time.ts';

const CHECK_EVERY_MS = 60_000;
const RETRY_AFTER_MS = 60 * 60_000;

/**
 * Reserve today's run. True if it is 7:00 or later in Riga and today's run is not done yet.
 * A run that did not finish can be tried again after an hour.
 */
export async function claimDailyRun(now: Date): Promise<string | null> {
  const { day, hour } = rigaTime(now);
  if (hour < DAILY_HOUR) return null;
  const created = await db.dailyRun.createMany({ data: { day, startedAt: now }, skipDuplicates: true });
  if (created.count === 1) return day;
  const retried = await db.dailyRun.updateMany({
    where: { day, finishedAt: null, startedAt: { lt: new Date(now.getTime() - RETRY_AFTER_MS) } },
    data: { startedAt: now },
  });
  return retried.count === 1 ? day : null;
}

/** The daily run: scout once for everyone, then send each user at most one email. */
export async function dailyRun(now = new Date()): Promise<void> {
  const day = await claimDailyRun(now);
  if (!day) return;
  console.log(`Daily scout for ${day} started`);
  const { phase } = await scoutAndWait();
  const { sent, failed } = await sendAlerts(day);
  const ok = phase === 'done' && failed === 0;
  if (ok) await db.dailyRun.update({ where: { day }, data: { finishedAt: new Date() } });
  console.log(`Daily scout for ${day}: ${sent} email(s) sent, ${ok ? 'finished' : 'trying again in an hour'}`);
}

/**
 * Asks every minute if the daily run is due. Unlike a timer set for 7:00, this also works when the
 * computer was asleep or switched off at 7:00.
 */
export function startDailySchedule(): void {
  let busy = false;
  const check = async () => {
    if (busy) return;
    busy = true;
    try {
      await dailyRun();
    } catch (error) {
      console.error(`Daily scout failed: ${errorMessage(error)}`);
    } finally {
      busy = false;
    }
  };
  void check();
  setInterval(check, CHECK_EVERY_MS);
}
