import { expect, it } from 'vitest';
import { canUse } from '../src/plan.ts';

it('gives the free plan every feature for now', () => {
  expect(canUse({ plan: 'free' }, 'emailAlerts')).toBe(true);
  expect(canUse({ plan: 'free' }, 'manualCheck')).toBe(true);
});
