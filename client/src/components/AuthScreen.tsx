import { type FormEvent, useState } from 'react';
import { account, ApiError } from '../api.ts';
import { Intro } from './Intro.tsx';

type Mode = 'signUp' | 'signIn' | 'forgot';

const MODES = {
  signUp: { title: 'Create your account', button: 'Create account' },
  signIn: { title: 'Welcome back', button: 'Sign in' },
  forgot: { title: 'Choose a new password', button: 'Send me a link' },
};
export const MIN_PASSWORD = 10;

interface Props {
  /** Shown above the form, for example after the account was deleted. */
  notice: string;
  startWith: 'signUp' | 'signIn';
  onSignedIn: () => void;
}

export function AuthScreen({ notice, startWith, onSignedIn }: Props) {
  const [mode, setMode] = useState<Mode>(startWith);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (next: Mode) => {
    setMode(next);
    setProblem('');
    setSentTo('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setProblem('');
    setBusy(true);
    try {
      if (mode === 'signIn') {
        await account.signIn(email, password);
        onSignedIn();
        return;
      }
      if (mode === 'signUp') await account.signUp(name.trim(), email, password);
      else await account.askNewPassword(email);
      setSentTo(email);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      // 403: the password is right, but the address is not confirmed. The server sent a new link.
      if (mode === 'signIn' && status === 403) setSentTo(email);
      else if (mode === 'signIn' && status === 401) setProblem('The email or password is not right.');
      else if (status === 429) setProblem('Too many tries. Wait a minute, then try again.');
      else if (status === 400 || status === 422) setProblem('Please check your email address and password.');
      else setProblem('The server did not answer. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="setup">
      <Intro />
      {sentTo ? (
        <div className="setup-form" role="status">
          <h2>Check your inbox</h2>
          <p>
            {mode === 'forgot'
              ? `If ${sentTo} has an account, we sent a link to choose a new password.`
              : `We sent a link to ${sentTo}. Open it to confirm your address and start scouting.`}
          </p>
          <p>Nothing there? Check the spam folder. If you already have an account, sign in instead.</p>
          <button className="link" onClick={() => change('signIn')}>Go to sign in</button>
        </div>
      ) : (
        <form className="setup-form" onSubmit={submit}>
          {notice && <p className="notice" role="status">{notice}</p>}
          <h2>{MODES[mode].title}</h2>
          {mode === 'signUp' && (
            <label className="field">
              First name (optional)
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="given-name" />
            </label>
          )}
          <label className="field">
            Email
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
          </label>
          {mode !== 'forgot' && (
            <label className="field">
              {mode === 'signUp' ? `Password (at least ${MIN_PASSWORD} characters)` : 'Password'}
              <input
                type="password"
                required
                minLength={mode === 'signUp' ? MIN_PASSWORD : undefined}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
              />
            </label>
          )}
          {problem && <p className="problem" role="alert">{problem}</p>}
          <button className="primary big" disabled={busy}>{MODES[mode].button}</button>
          <div className="form-links">
            {mode !== 'signIn' && (
              <button type="button" className="link" onClick={() => change('signIn')}>I already have an account</button>
            )}
            {mode !== 'signUp' && (
              <button type="button" className="link" onClick={() => change('signUp')}>Create an account</button>
            )}
            {mode === 'signIn' && (
              <button type="button" className="link" onClick={() => change('forgot')}>I forgot my password</button>
            )}
          </div>
        </form>
      )}
    </main>
  );
}
