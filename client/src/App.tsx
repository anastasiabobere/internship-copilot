import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { account, api, ApiError, type Job, type Options, type Profile, type Scout, type Settings, type Stage } from './api.ts';
import { AccountScreen } from './components/AccountScreen.tsx';
import { AuthScreen } from './components/AuthScreen.tsx';
import { NewPasswordPage, UnsubscribePage } from './components/EmailLinks.tsx';
import { Header } from './components/Header.tsx';
import { RadarScreen } from './components/RadarScreen.tsx';
import { ScoutScreen } from './components/ScoutScreen.tsx';
import { SetupScreen } from './components/SetupScreen.tsx';
import { TrackerScreen } from './components/TrackerScreen.tsx';
import { isBusy } from './text.ts';

export type Screen = 'loading' | 'auth' | 'setup' | 'scout' | 'radar' | 'tracker' | 'account';

const POLL_MS = 1500;

const { pathname, search } = window.location;
const query = new URLSearchParams(search);
/** A confirmation link that is too old brings the user back with ?error=... */
const LINK_ERROR = query.has('error')
  ? 'This link does not work any more. Sign in and we will send you a new one.'
  : '';

const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

/** Links from emails have their own small pages. Everything else is the app. */
export function App() {
  if (pathname === '/unsubscribe') return <LinkPage><UnsubscribePage id={query.get('id') ?? ''} /></LinkPage>;
  if (pathname === '/reset-password') return <LinkPage><NewPasswordPage token={query.get('token')} /></LinkPage>;
  return <MainApp />;
}

const LinkPage = ({ children }: { children: ReactNode }) => (
  <div className="app">
    <Header screen="auth" trackedCount={0} scout={null} profile={null} onScreen={() => {}} onPause={() => {}} />
    {children}
  </div>
);

function MainApp() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [options, setOptions] = useState<Options | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [scout, setScout] = useState<Scout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(LINK_ERROR);
  const [authMode, setAuthMode] = useState<'signUp' | 'signIn'>(LINK_ERROR ? 'signIn' : 'signUp');

  /** Forget everything about the user and show the sign-in screen. */
  const leave = useCallback((message: string, mode: 'signUp' | 'signIn' = 'signIn') => {
    setProfile(null);
    setJobs([]);
    setScout(null);
    setError(null);
    setNotice(message);
    setAuthMode(mode);
    setScreen('auth');
  }, []);

  const reloadJobs = useCallback(async () => setJobs(await api.jobs()), []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [me, allOptions, jobList, scoutState] = await Promise.all([
        api.profile(),
        api.options(),
        api.jobs(),
        api.scout(),
      ]);
      setProfile(me);
      setOptions(allOptions);
      setJobs(jobList);
      setScout(scoutState);
      setNotice('');
      setScreen(me.skills.length > 0 ? 'radar' : 'setup');
    } catch (error) {
      if (isSignedOut(error)) return setScreen('auth');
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
    } catch (error) {
      if (isSignedOut(error)) leave('You were signed out. Please sign in again.');
      else setError('That did not work. Please try again.');
      return false;
    }
  }, [leave]);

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

  const saveProfile = (change: Partial<Settings>) =>
    attempt(async () => {
      setProfile(await api.saveProfile(change));
      await reloadJobs();
    });

  const changeJob = (id: number, change: { stage?: Stage | null; hidden?: boolean }) =>
    attempt(async () => {
      await api.changeJob(id, change);
      await reloadJobs();
    });

  const inApp = screen === 'radar' || screen === 'tracker' || screen === 'account';
  return (
    <div className="app">
      <Header
        screen={screen}
        trackedCount={jobs.filter((job) => job.stage).length}
        scout={scout}
        profile={inApp ? profile : null}
        onScreen={(next) => {
          setError(null);
          setScreen(next);
        }}
        onPause={(paused) => void saveProfile({ paused })}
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
      {screen === 'auth' && (
        <AuthScreen
          key={authMode}
          notice={notice}
          startWith={authMode}
          onSignedIn={() => {
            setScreen('loading');
            void load();
          }}
        />
      )}
      {screen === 'setup' && profile && options && (
        <SetupScreen
          profile={profile}
          options={options}
          onCancel={() => setScreen('radar')}
          onSave={async (next) => {
            const isNew = profile.skills.length === 0;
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
          onLearn={(skill) => saveProfile({ skills: [...profile.skills, skill] })}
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
      {screen === 'account' && profile && scout && (
        <AccountScreen
          profile={profile}
          scout={scout}
          onChange={(change) => void saveProfile(change)}
          onCheck={() => void startScout()}
          onEdit={() => setScreen('setup')}
          onSignOut={() =>
            void attempt(async () => {
              await account.signOut();
              leave('You are signed out.');
            })
          }
          onDeleted={() => leave('Your account and data are deleted.', 'signUp')}
        />
      )}
      {screen === 'tracker' && <TrackerScreen jobs={jobs} onMove={(id, stage) => changeJob(id, { stage })} />}
    </div>
  );
}
