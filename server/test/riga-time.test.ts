import { expect, it } from 'vitest';
import { rigaTime } from '../src/riga-time.ts';

it.each([
  ['2026-12-23T05:00:00Z', '2026-12-23', 7], // winter: two hours ahead
  ['2026-07-01T04:00:00Z', '2026-07-01', 7], // summer: three hours ahead
  ['2026-12-23T22:30:00Z', '2026-12-24', 0], // already the next day in Riga
])('%s is %s, hour %i', (utc, day, hour) => expect(rigaTime(new Date(utc))).toEqual({ day, hour }));
