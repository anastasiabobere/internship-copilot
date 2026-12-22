import type { Scout } from '../api.ts';
import type { Screen } from '../App.tsx';
import { isBusy, scoutText } from '../text.ts';

interface Props {
  screen: Screen;
  trackedCount: number;
  /** Null on the setup and scouting screens, which have no navigation. */
  scout: Scout | null;
  onScreen: (screen: Screen) => void;
  onCheck: () => void;
}

export function Header({ screen, trackedCount, scout, onScreen, onCheck }: Props) {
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
      {scout && (
        <>
          <nav aria-label="Main">
            {tab('radar', 'Radar')}
            {tab('tracker', `Tracker (${trackedCount})`)}
          </nav>
          <div className="status">
            <span>{scoutText(scout)}</span>
            <button className="outline" onClick={onCheck} disabled={isBusy(scout)}>
              Check now
            </button>
          </div>
        </>
      )}
    </header>
  );
}
