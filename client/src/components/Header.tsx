import type { Profile, Scout } from '../api.ts';
import type { Screen } from '../App.tsx';
import { isBusy, nextCheckText, scoutText } from '../text.ts';

interface Props {
  screen: Screen;
  trackedCount: number;
  scout: Scout | null;
  /** Null on screens without navigation, such as sign-in and setup. */
  profile: Profile | null;
  onScreen: (screen: Screen) => void;
  onPause: (paused: boolean) => void;
}

export function Header({ screen, trackedCount, scout, profile, onScreen, onPause }: Props) {
  const tab = (target: Screen, label: string) => (
    <button className="tab" aria-current={screen === target ? 'page' : undefined} onClick={() => onScreen(target)}>
      {label}
    </button>
  );
  return (
    <header className="header">
      <div className="brand">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="12.5" stroke="#9AD4E6" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="6.5" stroke="#9AD4E6" strokeWidth="1.5" />
          <circle cx="19" cy="9" r="4" fill="#FF8A3D" />
        </svg>
        <span>Internship Copilot</span>
      </div>
      {profile && scout && (
        <>
          <nav aria-label="Main">
            {tab('radar', 'Radar')}
            {tab('tracker', `Tracker (${trackedCount})`)}
            {tab('account', 'Account')}
          </nav>
          <div className="status">
            <span>{profile.paused ? 'Scout paused' : isBusy(scout) ? scoutText(scout) : nextCheckText()}</span>
            <button className="outline" onClick={() => onPause(!profile.paused)}>
              {profile.paused ? 'Resume scout' : 'Pause scout'}
            </button>
          </div>
        </>
      )}
    </header>
  );
}
