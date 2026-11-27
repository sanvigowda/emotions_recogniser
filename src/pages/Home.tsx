import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bruno } from '../components/Bruno';
import { Icon } from '../components/Icon';
import { MODE_BY_ID } from '../config/modes';
import { STICKERS } from '../config/stickers';
import { loadBaseline } from '../face/baseline';
import { EXPRESSION_BY_ID } from '../face/expressions';
import { backend } from '../lib/backend';
import { formatDate, progressFor } from '../lib/progress';
import { useProfile } from '../lib/session';
import type { Attempt, EarnedSticker } from '../lib/types';

/** Bruno's colours for the disc behind each goal face, in order. */
const RINGS = ['#df5a3b', '#4f9a97', '#efb93a', '#b0703f', '#efe3c6'];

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

  // Suggest the goal practised least, so Bruno nudges toward variety.
  const suggestion = [...profile.goals].sort(
    (a, b) => progressFor(attempts, a).attempts - progressFor(attempts, b).attempts,
  )[0];
  const suggested = EXPRESSION_BY_ID[suggestion];

  return (
    <section className="stack">
      <div className="hello">
        <div className="stack">
          <h1>Hi {profile.displayName || 'there'}!</h1>
          <p className="bubble">
            {baseline ? (
              <>
                Let's try a <strong>{suggested.label.toLowerCase()}</strong> face today.{' '}
                {suggested.lookFor}
              </>
            ) : (
              <>First, let me see your relaxed face, so every score is about you.</>
            )}
          </p>
          <p className="muted with-icons">
            <Icon name={mode.icon} size={22} /> {mode.name} mode
            <span aria-hidden>·</span>
            <Icon name="book" size={22} /> {stickers.length} of {STICKERS.length} stickers
            <span aria-hidden>·</span>
            <Link to="/goals">Change goals</Link>
          </p>
        </div>
        <Bruno expression={baseline ? suggestion : 'neutral'} className="bruno-hero" size={180} />
      </div>

      <div className="card baseline-card">
        <div>
          <h2>Your resting face</h2>
          <p className="muted">
            {baseline
              ? `Checked ${formatDate(baseline.capturedAt)}. Scores measure change from your own resting face.`
              : 'A quick 3-second look at your relaxed face before you practise.'}
          </p>
        </div>
        <Link className={baseline ? 'button' : 'button primary'} to="/calibrate">
          {baseline ? 'Check again' : 'Start'}
        </Link>
      </div>

      <h2>Your goals</h2>
      <div className="grid">
        {profile.goals.map((id, i) => {
          const e = EXPRESSION_BY_ID[id];
          const p = progressFor(attempts, id);
          return (
            <div key={id} className="card goal">
              <Bruno expression={id} size={76} ring={RINGS[i % RINGS.length]} decorative />
              <h3>{e.label}</h3>
              {p.attempts ? (
                <p className="muted">
                  Best {p.best}% · first try {p.first}%
                </p>
              ) : (
                <p className="muted">Not practised yet</p>
              )}
              <div className="mini-meter" aria-hidden>
                <span style={{ width: `${p.best ?? 0}%` }} />
              </div>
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
