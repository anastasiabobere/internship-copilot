import { describe, expect, it } from 'vitest';
import { distanceFor, layoutRadar } from './radar.ts';

const fromCentre = ({ left, top }: { left: number; top: number }) => Math.hypot(left - 50, top - 50);
const gaps = (points: { left: number; top: number }[]) =>
  points.flatMap((a, i) => points.slice(i + 1).map((b) => Math.hypot(a.left - b.left, a.top - b.top)));

describe('layoutRadar', () => {
  it('uses the distance rule from the design', () => {
    expect(distanceFor(100)).toBe(14);
    expect(distanceFor(50)).toBe(30);
    expect(distanceFor(0)).toBe(46);
  });

  it.each([
    ['all 0%', 0, 12, 7.5],
    ['all 50%', 50, 12, 7.5],
    ['all 100%', 100, 11, 7.5],
    ['all 0% on a phone', 0, 12, 13],
  ])('spreads out %s', (_, score, count, minGap) => {
    const jobs = Array.from({ length: count }, (_, i) => ({ id: i * 21 + 3, score }));
    const points = [...layoutRadar(jobs, minGap).values()];
    expect(Math.min(...gaps(points))).toBeGreaterThanOrEqual(minGap);
    for (const point of points) expect(fromCentre(point)).toBeCloseTo(distanceFor(score));
  });

  it('gives the same place every time, in any order', () => {
    const jobs = [{ id: 5, score: 40 }, { id: 9, score: 80 }, { id: 2, score: 0 }];
    expect(layoutRadar([...jobs].reverse(), 7.5)).toEqual(layoutRadar(jobs, 7.5));
  });

  it('moves a dot straight inward when its score rises and nothing is in the way', () => {
    const before = layoutRadar([{ id: 7, score: 50 }], 7.5).get(7)!;
    const after = layoutRadar([{ id: 7, score: 100 }], 7.5).get(7)!;
    expect(fromCentre(after)).toBeLessThan(fromCentre(before));
    expect(Math.atan2(after.top - 50, after.left - 50)).toBeCloseTo(Math.atan2(before.top - 50, before.left - 50));
  });
});
