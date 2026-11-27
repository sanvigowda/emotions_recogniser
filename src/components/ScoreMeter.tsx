import { confidenceLabel } from '../face/expressions';

interface Props {
  score: number;
  threshold: number;
  /** 0..1 progress through the required hold time. */
  hold: number;
  holdSeconds: number;
}

/**
 * Shows how strongly the expression is detected, with a marker for the goal.
 * Wording describes our confidence, never a right/wrong verdict.
 */
export function ScoreMeter({ score, threshold, hold, holdSeconds }: Props) {
  const pct = Math.round(score * 100);
  return (
    <div className="meter">
      <div className="meter-label">
        <strong>{confidenceLabel(score)}</strong>
        <span>{pct}%</span>
      </div>
      <div
        className="meter-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="How clearly we see the expression"
      >
        <div className="meter-fill" style={{ width: `${pct}%` }} />
        <div className="meter-goal" style={{ left: `${threshold * 100}%` }} title="Goal line" />
      </div>
      {hold > 0 ? (
        <div className="hold-row" role="status">
          <div className="hold">
            <div className="hold-fill" style={{ width: `${hold * 100}%` }} />
          </div>
          <span>Hold it…</span>
        </div>
      ) : (
        <p className="meter-hint">
          Reach the line and hold for {holdSeconds} second{holdSeconds === 1 ? '' : 's'}.
        </p>
      )}
    </div>
  );
}
