export const MAX_ON_RADAR = 12;

/** Distance from the centre in percent of the radar's width: 100% match is 14, 0% is 46. */
export const distanceFor = (score: number) => 14 + (100 - score) * 0.32;

export interface Point {
  left: number;
  top: number;
}

/** The golden angle puts neighbouring IDs far apart, and one ID always gets the same angle. */
const stableAngle = (id: number) => (id * 137.508) % 360;

function pointAt(angle: number, distance: number): Point {
  const radians = (angle * Math.PI) / 180;
  return { left: 50 + distance * Math.cos(radians), top: 50 + distance * Math.sin(radians) };
}

const STEP = 4;

/**
 * Place the dots. Each dot keeps its exact distance, because that shows the score. If it would
 * overlap another dot, it turns around the centre to the nearest free angle.
 * `minGap` is the smallest distance between two dot centres, in percent of the radar's width.
 */
export function layoutRadar(jobs: { id: number; score: number }[], minGap: number): Map<number, Point> {
  const placed = new Map<number, Point>();
  // Always place in ID order, so a new score for one job does not reorder the others.
  for (const { id, score } of [...jobs].sort((a, b) => a.id - b.id)) {
    const distance = distanceFor(score);
    let best = pointAt(stableAngle(id), distance);
    let bestGap = -1;
    for (let turn = 0; turn <= 180 && bestGap < minGap; turn += STEP) {
      for (const direction of [1, -1]) {
        const point = pointAt(stableAngle(id) + turn * direction, distance);
        const gap = Math.min(
          ...[...placed.values()].map((other) => Math.hypot(point.left - other.left, point.top - other.top)),
        );
        if (gap > bestGap) [best, bestGap] = [point, gap];
        if (bestGap >= minGap) break;
      }
    }
    placed.set(id, best);
  }
  return placed;
}
