import { type FormEvent, useState } from 'react';
import { account, ApiError, type Profile, type Scout, type Settings } from '../api.ts';
import { clock, isBusy, scoutText } from '../text.ts';

interface Props {
  profile: Profile;
  scout: Scout;
  onChange: (change: Partial<Settings>) => void;
  onCheck: () => void;
  onEdit: () => void;
  onSignOut: () => void;
  onDeleted: () => void;
}

export function AccountScreen({ profile, scout, onChange, onCheck, onEdit, onSignOut, onDeleted }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    setProblem('');
    try {
      await account.remove(password);
      onDeleted();
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      setProblem(
        status === 400
          ? 'The password is not right. Your account was not deleted.'
          : status === 429
            ? 'Too many tries. Wait a minute, then try again.'
            : 'That did not work. Please try again.',
      );
    }
  };

  const resting = scout.checkAgainAt !== null && Date.parse(scout.checkAgainAt) > Date.now();
  return (
    <main className="account">
      <h1>Your account</h1>
      <section>
        <h2>Signed in</h2>
        <p>{profile.email}</p>
        <button className="outline" onClick={onSignOut}>Sign out</button>
      </section>
      <section>
        <h2>Your scout</h2>
        <p>
          {profile.paused
            ? 'Paused. You get no new internships and no emails.'
            : 'It looks for new internships every day at 7:00, Riga time.'}{' '}
          {scoutText(scout)}.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={profile.emailAlerts}
            onChange={(event) => onChange({ emailAlerts: event.target.checked })}
          />
          <span>Email me when there are new strong matches. At most one email a day.</span>
        </label>
        <button className="outline" onClick={onCheck} disabled={isBusy(scout) || resting}>Check now</button>
        {resting && !isBusy(scout) && <p>You can check again at {clock(scout.checkAgainAt!)}.</p>}
        <button className="link" onClick={onEdit}>Edit skills and places</button>
      </section>
      <section>
        <h2>Your data</h2>
        <p>Download everything we store about you as one file.</p>
        <a className="outline" href="/api/me/export" download>Download my data</a>
      </section>
      <section>
        <h2>Delete account</h2>
        <p>This removes your account, skills and tracker. It cannot be undone.</p>
        {deleting ? (
          <form className="delete-form" onSubmit={remove}>
            <label className="field">
              Your password
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>
            {problem && <p className="problem" role="alert">{problem}</p>}
            <div className="form-links">
              <button className="outline-orange">Delete for good</button>
              <button type="button" className="outline" onClick={() => setDeleting(false)}>Keep my account</button>
            </div>
          </form>
        ) : (
          <button className="outline" onClick={() => setDeleting(true)}>Delete my account</button>
        )}
      </section>
    </main>
  );
}
