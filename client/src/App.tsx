import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Job, type Profile, type Scout, type Stage } from './api.ts';
import { Header } from './components/Header.tsx';
import { RadarScreen } from './components/RadarScreen.tsx';
import { ScoutScreen } from './components/ScoutScreen.tsx';
import { SetupScreen } from './components/SetupScreen.tsx';
import { TrackerScreen } from './components/TrackerScreen.tsx';
import { isBusy } from './text.ts';

export type Screen = 'loading' | 'setup' | 'scout' | 'radar' | 'tracker';

const POLL_MS = 1500;

export function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [scout, setScout] = useState<Scout | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadJobs = useCallback(async () => setJobs(await api.jobs()), []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [me, allSkills, jobList, scoutState] = await Promise.all([
        api.profile(),
        api.skills(),
        api.jobs(),
        api.scout(),
      ]);
      setProfile(me);
      setSkills(allSkills);
      setJobs(jobList);
      setScout(scoutState);
      setScreen(me ? 'radar' : 'setup');
    } catch {
      setError('Could not reach the server. Check that "npm run dev" is still running.');
    }
  }, []);
  useEffect(() => void load(), [load]);

  /** Run a change and show a message if it fails. */
  const attempt = useCallback(async (change: () => Promise<unknown>) => {
    setError(null);
    try {
      await change();
      return true;
    } catch {
      setError('That did not work. Please try again.');
      return false;
    }
  }, []);

  // While a scout runs, ask for its real progress and reload jobs whenever something is new.
  const busy = isBusy(scout);
  const seen = useRef('');
  useEffect(() => {
    if (!busy) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await api.scout();
        const news = `${next.phase} ${next.reading?.done}`;
        if (next.phase !== 'fetching' && news !== seen.current) await reloadJobs();
        seen.current = news;
        if (active) setScout(next);
      } catch {
        // The server may be restarting. Keep asking.
      }
      if (active) timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS / 3);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [busy, reloadJobs]);

  const startScout = () =>
    attempt(async () => {
      await api.startScout();
      setScout(await api.scout());
    });

  const saveProfile = (next: Profile) =>
    attempt(async () => {
      setProfile(await api.saveProfile(next));
      await reloadJobs();
    });

  const changeJob = (id: number, change: { stage?: Stage | null; hidden?: boolean }) =>
    attempt(async () => {
      await api.changeJob(id, change);
      await reloadJobs();
    });

  const inApp = screen === 'radar' || screen === 'tracker';
  return (
    <div className="app">
      <Header
        screen={screen}
        trackedCount={jobs.filter((job) => job.stage).length}
        scout={inApp ? scout : null}
        onScreen={(next) => {
          setError(null);
          setScreen(next);
        }}
        onCheck={startScout}
      />
      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          {screen === 'loading' && (
            <button className="quiet" onClick={() => void load()}>
              Try again
            </button>
          )}
        </div>
      )}
      {screen === 'loading' && !error && (
        <main className="loading" role="status">
          Loading your radar
        </main>
      )}
      {screen === 'setup' && (
        <SetupScreen
          profile={profile}
          allSkills={skills}
          onCancel={() => setScreen('radar')}
          onSave={async (next) => {
            const isNew = profile === null;
            if (!(await saveProfile(next))) return;
            if (isNew) {
              setScreen('scout');
              await startScout();
            } else setScreen('radar');
          }}
        />
      )}
      {screen === 'scout' && (
        <ScoutScreen scout={scout} jobs={jobs} onRetry={startScout} onContinue={() => setScreen('radar')} />
      )}
      {screen === 'radar' && profile && (
        <RadarScreen
          profile={profile}
          jobs={jobs.filter((job) => job.onRadar)}
          onLearn={(skill) => saveProfile({ ...profile, skills: [...profile.skills, skill] })}
          onChange={changeJob}
          onUnhide={(ids) =>
            attempt(async () => {
              await Promise.all(ids.map((id) => api.changeJob(id, { hidden: false })));
              await reloadJobs();
            })
          }
          onEdit={() => setScreen('setup')}
          onTracker={() => setScreen('tracker')}
        />
      )}
      {screen === 'tracker' && <TrackerScreen jobs={jobs} onMove={(id, stage) => changeJob(id, { stage })} />}
    </div>
  );
}
