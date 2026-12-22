import type { Job } from '../api.ts';
import { dateText, hoursText, placeText, sourceText, STAGES } from '../text.ts';

interface Props {
  job: Job;
  onLearn: (skill: string) => void;
  onSave: () => void;
  onHide: () => void;
}

const NO_SCORE = {
  no_skills: { title: 'Skills not listed', text: 'This ad names no required skills, so there is no score.' },
  waiting: { title: 'Not read yet', text: 'The AI has not read this ad yet. The score appears after that.' },
  failed: { title: 'No score', text: 'The AI could not read this ad. Open it to see what it asks for.' },
};

export function Detail({ job, onLearn, onSave, onHide }: Props) {
  const total = job.have.length + job.gaps.length;
  const stage = STAGES.find(({ id }) => id === job.stage);
  return (
    <>
      <div className="detail-head">
        <h2>{job.title}</h2>
        <div className="detail-company">{job.company}, {placeText(job)}</div>
        <div className="detail-meta">{hoursText(job)}</div>
        <div className="detail-meta">
          {job.deadline ? `Apply by ${dateText(job.deadline)}` : 'No deadline given'}. Found on {sourceText(job)}.
        </div>
        <a href={job.url} target="_blank" rel="noopener noreferrer">
          Open the original ad<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
      {job.reading === 'scored' ? (
        <div className="detail-score">
          <div className="big-score">{job.score}%</div>
          <div>
            {job.gaps.length > 0
              ? `You have ${job.have.length} of the ${total} skills in this ad.`
              : 'You have every skill in this ad. Apply first.'}
          </div>
        </div>
      ) : (
        <div className="no-score">
          <strong>{NO_SCORE[job.reading].title}</strong>
          <p>{NO_SCORE[job.reading].text}</p>
        </div>
      )}
      {job.have.length > 0 && (
        <div className="have">
          <h3>You already have</h3>
          <ul>{job.have.map((skill) => <li key={skill}>{skill}</li>)}</ul>
        </div>
      )}
      {job.gaps.length > 0 && (
        <div className="gaps">
          <h3>Close the gap</h3>
          <ul>
            {job.gaps.map(({ name, tip }) => (
              <li key={name}>
                <div>
                  <div className="gap-name">{name}</div>
                  <div className="gap-tip">{tip}</div>
                </div>
                <button aria-label={`I have learned ${name}`} onClick={() => onLearn(name)}>Learned it</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="detail-actions">
        <button className="primary" onClick={onSave}>{stage ? `In tracker: ${stage.name}` : 'Save to tracker'}</button>
        <button className="outline-dark" onClick={onHide}>Not for me</button>
      </div>
    </>
  );
}
