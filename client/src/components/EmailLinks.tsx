import { type FormEvent, useState } from 'react';
import { account, api } from '../api.ts';
import { MIN_PASSWORD } from './AuthScreen.tsx';

const openApp = () => window.location.assign('/');

/** Opened from the link in an alert email. Works without signing in. */
export function UnsubscribePage({ id }: { id: string }) {
  const [state, setState] = useState<'ask' | 'done' | 'failed'>('ask');
  const stop = () => api.unsubscribe(id).then(() => setState('done'), () => setState('failed'));
  return (
    <main className="message">
      <h1>{state === 'done' ? 'You will get no more alerts' : 'Stop email alerts?'}</h1>
      <p role="status">
        {state === 'done'
          ? 'Your account and tracker stay as they are. You can switch alerts on again on the account page.'
          : state === 'failed'
            ? 'That did not work. Please try again.'
            : 'You will still see new internships on your radar.'}
      </p>
      {state === 'done' ? (
        <button className="outline" onClick={openApp}>Open Internship Copilot</button>
      ) : (
        <button className="primary" onClick={stop}>Stop the emails</button>
      )}
    </main>
  );
}

/** Opened from the link in a "Choose a new password" email. */
export function NewPasswordPage({ token }: { token: string | null }) {
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'ask' | 'done' | 'failed'>(token ? 'ask' : 'failed');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await account.setNewPassword(token!, password).then(() => setState('done'), () => setState('failed'));
  };

  if (state !== 'ask') {
    return (
      <main className="message">
        <h1>{state === 'done' ? 'Your new password is saved' : 'This link does not work any more'}</h1>
        <p role="status">
          {state === 'done'
            ? 'All browsers were signed out. Sign in with the new password.'
            : 'It works once and only for one hour. Ask for a new link on the sign-in page.'}
        </p>
        <button className="primary" onClick={openApp}>Go to sign in</button>
      </main>
    );
  }
  return (
    <main className="message">
      <h1>Choose a new password</h1>
      <form className="delete-form" onSubmit={submit}>
        <label className="field">
          New password (at least {MIN_PASSWORD} characters)
          <input
            type="password"
            required
            minLength={MIN_PASSWORD}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        <button className="primary">Save password</button>
      </form>
    </main>
  );
}
