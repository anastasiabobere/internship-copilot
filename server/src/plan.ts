import type { Plan, User } from './generated/prisma/client.ts';

/** Which plans include which feature. Everything is free for now. */
const FEATURES = {
  emailAlerts: ['free', 'pro'],
  manualCheck: ['free', 'pro'],
} satisfies Record<string, Plan[]>;

export type Feature = keyof typeof FEATURES;

/** The only place that decides what a plan includes. */
export function canUse(user: Pick<User, 'plan'>, feature: Feature): boolean {
  const plans: Plan[] = FEATURES[feature];
  return plans.includes(user.plan);
}
