import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MODE_BY_ID } from '../config/modes';
import { STICKERS } from '../config/stickers';
import { loadBaseline } from '../face/baseline';
import { EXPRESSION_BY_ID } from '../face/expressions';
import { backend } from '../lib/backend';
import { formatDate, progressFor } from '../lib/progress';
import { useProfile } from '../lib/session';
import type { Attempt, EarnedSticker } from '../lib/types';

export function Home() {
  const profile = useProfile();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [stickers, setStickers] = useState<EarnedSticker[]>([]);
  const baseline = loadBaseline(profile.id);
  const mode = MODE_BY_ID[profile.mode!];

  useEffect(() => {
    backend.listAttempts(profile.id).then(setAttempts);
    backend.listStickers(profile.id).then(setStickers);
  }, [profile.id]);

  return (
    <section className="stack">
      <div className="hello">
        <div>
          <h1>Hi {profile.displayName || 'there'}!</h1>
          <p className="muted">
            {mode.emoji} {mode.name} mode · {stickers.length} of {STICKERS.length} stickers ·{' '}
            <Link to="/goals">Change goals</Link>
          </p>
        </div>
      </div>

      <div className="card baseline-card">
        <div>
          <strong>Your resting face</strong>
          <p className="muted">
            {baseline
              ? `Checked ${formatDate(baseline.capturedAt)}. Scores measure change from your own resting face.`
              : 'Before practising, we take a quick look at your relaxed face so every score is about you.'}
          </p>
        </div>
        <Link className={baseline ? 'button' : 'button primary'} to="/calibrate">
          {baseline ? 'Check again' : 'Start'}
        </Link>
      </div>

      <h2>Your goals</h2>
      <div className="grid">
        {profile.goals.map((id) => {
          const e = EXPRESSION_BY_ID[id];
          const p = progressFor(attempts, id);
          return (
            <div key={id} className="card goal">
              <span className="choice-emoji" aria-hidden>
                {e.emoji}
              </span>
              <strong>{e.label}</strong>
              {p.attempts ? (
                <p className="muted">
                  Best {p.best}% · first try {p.first}% · {p.attempts} practice
                  {p.attempts === 1 ? '' : 's'}
                </p>
              ) : (
                <p className="muted">Not practised yet</p>
              )}
              <Link
                className="button primary"
                to={baseline ? `/practice/${id}` : `/calibrate?next=/practice/${id}`}
              >
                Practise
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
