export type Place = 'riga' | 'remote' | 'europe';
export type Stage = 'saved' | 'applied' | 'interview' | 'offer';

export interface Profile {
  name: string;
  skills: string[];
  places: Place[];
}

/** The same shape as JobView in server/src/api/jobs.ts. */
export interface Job {
  id: number;
  title: string;
  company: string;
  location: string | null;
  places: (Place | 'elsewhere' | 'unclear')[];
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

/** The same shape as ScoutProgress in server/src/api/scout-state.ts, plus the last check. */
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
}

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export const api = {
  skills: () => request<string[]>('GET', '/skills'),
  profile: () => request<Profile | null>('GET', '/me'),
  saveProfile: (profile: Profile) => request<Profile>('PUT', '/me', profile),
  jobs: () => request<Job[]>('GET', '/jobs'),
  changeJob: (id: number, change: { stage?: Stage | null; hidden?: boolean }) =>
    request('PUT', `/jobs/${id}`, change),
  scout: () => request<Scout>('GET', '/scout'),
  startScout: () => request('POST', '/scout', {}),
};
