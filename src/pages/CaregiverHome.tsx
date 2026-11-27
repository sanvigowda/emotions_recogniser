import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bruno } from '../components/Bruno';
import { StickerFace } from '../components/StickerFace';
import { MODE_BY_ID } from '../config/modes';
import { STICKER_BY_ID, tierFor } from '../config/stickers';
import { EXPRESSION_BY_ID, EXPRESSIONS } from '../face/expressions';
import { backend } from '../lib/backend';
import { formatDate, progressFor } from '../lib/progress';
import type { LearnerSummary } from '../lib/types';

export function CaregiverHome() {
  const [learners, setLearners] = useState<LearnerSummary[] | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => backend.listLearners().then(setLearners), []);
  useEffect(() => {
    load();
  }, [load]);

  async function link(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await backend.linkWithCode(code);
      setCode('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <section className="stack">
      <h1>Learners</h1>
      <p className="muted">
        Scores show how far each person moves from their own resting face. They are not compared
        with anyone else.
      </p>

      <form className="card row" onSubmit={link}>
        <label className="grow">
          Add a learner with their share code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. K7Q2MX"
            required
          />
        </label>
        <button className="primary">Add</button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>

      {learners?.length === 0 && (
        <p className="muted">
          No learners yet. A learner can find their share code in their Settings page.
        </p>
      )}

      {learners?.map(({ profile, attempts, stickers }) => {
        const goals = profile.goals.length ? profile.goals : EXPRESSIONS.map((e) => e.id);
        const last = attempts.at(-1)?.createdAt;
        return (
          <article key={profile.id} className="card stack">
            <header className="learner-head">
              <h2>{profile.displayName || 'Learner'}</h2>
              <span className="muted">
                {profile.mode ? `${MODE_BY_ID[profile.mode].name} mode` : 'Setting up'} ·{' '}
                {last ? `last practised ${formatDate(last)}` : 'not practised yet'}
              </span>
            </header>
            <table className="progress-table">
              <thead>
                <tr>
                  <th>Expression</th>
                  <th>Practices</th>
                  <th>First try</th>
                  <th>Best</th>
                </tr>
              </thead>
              <tbody>
                {goals.map((id) => {
                  const p = progressFor(attempts, id);
                  const e = EXPRESSION_BY_ID[id];
                  return (
                    <tr key={id}>
                      <td className="with-icons">
                        <Bruno expression={id} size={30} decorative /> {e.label}
                      </td>
                      <td>{p.attempts}</td>
                      <td>{p.first ?? '–'}{p.first !== null && '%'}</td>
                      <td>{p.best ?? '–'}{p.best !== null && '%'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {stickers.length ? (
              <div className="sticker-row" aria-label="Stickers earned">
                {stickers
                  .filter((s) => STICKER_BY_ID[s.stickerId])
                  .map((s) => (
                    <span key={s.stickerId} title={STICKER_BY_ID[s.stickerId].name}>
                      <StickerFace
                        sticker={STICKER_BY_ID[s.stickerId]}
                        tier={tierFor(STICKER_BY_ID[s.stickerId], attempts).level}
                        size={34}
                      />
                    </span>
                  ))}
              </div>
            ) : (
              <p className="muted">No stickers yet</p>
            )}
          </article>
        );
      })}
    </section>
  );
}
