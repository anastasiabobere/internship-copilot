export const DAILY_HOUR = 7;

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Riga',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

/** The date and hour on a clock in Riga. Summer time is handled by Intl. */
export function rigaTime(now: Date): { day: string; hour: number } {
  const get = Object.fromEntries(parts.formatToParts(now).map(({ type, value }) => [type, value]));
  return { day: `${get['year']}-${get['month']}-${get['day']}`, hour: Number(get['hour']) };
}
