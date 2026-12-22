import { roles } from './config/roles.ts';

/** Which roles an ad's title fits. This is our own rule, so it also works before the AI reads the ad. */
export function rolesOf(title: string): string[] {
  const found = roles.filter(({ pattern }) => pattern.test(title)).map(({ id }) => id);
  return found.length > 0 ? found : ['other'];
}
