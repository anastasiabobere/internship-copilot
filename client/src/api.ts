export type Hours = 'part' | 'full';
export type Stage = 'saved' | 'applied' | 'interview' | 'offer';

/** What the user can change. */
export interface Settings {
  name: string;
  /** Empty until the setup is finished. */
  skills: string[];
  /** Empty means any kind. */
  roles: string[];
  /** Empty means both. */
  hours: Hours[];
  places: string[];
  emailAlerts: boolean;
  paused: boolean;
}

/** The same shape as publicProfile in server/src/api/app.ts. */
export interface Profile extends Settings {
  email: string;
  plan: 'free' | 'pro';
}

/** What the setup screen can offer. The lists live in server/src/config. */
export interface Options {
  roles: { id: string; name: string; suggested: string[] }[];
  skillGroups: { name: string; skills: { name: string; aliases?: string[] }[] }[];
  places: { id: string; name: string }[];
}

/** The same shape as JobView in server/src/api/jobs.ts. */
export interface Job {
  id: number;
  title: string;
  company: string;
  location: string | null;
  /** Place IDs, or "elsewhere" or "unclear". */
  places: string[];
  /** Empty if the ad does not say. */
  hours: Hours[];
  source: 'arbeitnow' | 'greenhouse' | 'lever' | 'ashby';
  url: string;
  deadline: string | null;
  reading: 'scored' | 'no_skills' | 'waiting' | 'failed';
  score: number | null;
  have: string[];
  gaps: { name: string; tip: string }[];
  onRadar: boolean;
  hidden: boolean;
  stage: Stage | null;
}

/** The same shape as ScoutProgress in server/src/api/scout-state.ts, plus the times of the checks. */
export interface Scout {
  phase: 'idle' | 'fetching' | 'reading' | 'done' | 'failed';
  sources: {
    id: Job['source'];
    name: string;
    state: 'waiting' | 'fetching' | 'saving' | 'done';
    internships: number;
    problems: number;
  }[];
  reading: { done: number; total: number; stopped: boolean } | null;
  lastCheck: string | null;
  /** When "Check now" works again, or null if it works now. */
  checkAgainAt: string | null;
}

/** The server said no. Status 401 means the user is not signed in. */
export class ApiError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<T>;
}

export const api = {
  options: () => request<Options>('GET', '/options'),
  profile: () => request<Profile>('GET', '/me'),
  saveProfile: (change: Partial<Settings>) => request<Profile>('PUT', '/me', change),
  jobs: () => request<Job[]>('GET', '/jobs'),
  changeJob: (id: number, change: { stage?: Stage | null; hidden?: boolean }) =>
    request('PUT', `/jobs/${id}`, change),
  scout: () => request<Scout>('GET', '/scout'),
  startScout: () => request('POST', '/scout', {}),
  unsubscribe: (id: string) => request('POST', `/unsubscribe/${encodeURIComponent(id)}`, {}),
};

/** Better Auth's own endpoints on our server. */
export const account = {
  signUp: (name: string, email: string, password: string) =>
    request('POST', '/auth/sign-up/email', { name, email, password, callbackURL: '/' }),
  signIn: (email: string, password: string) =>
    request('POST', '/auth/sign-in/email', { email, password, callbackURL: '/' }),
  signOut: () => request('POST', '/auth/sign-out', {}),
  askNewPassword: (email: string) =>
    request('POST', '/auth/request-password-reset', { email, redirectTo: '/reset-password' }),
  setNewPassword: (token: string, newPassword: string) =>
    request('POST', '/auth/reset-password', { token, newPassword }),
  remove: (password: string) => request('POST', '/auth/delete-user', { password }),
};
