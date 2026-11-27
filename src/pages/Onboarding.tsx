import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MODES, MODE_BY_ID, type ModeId } from '../config/modes';
import { EXPRESSIONS, type ExpressionId } from '../face/expressions';
import { backend } from '../lib/backend';
import { useProfile, useSession } from '../lib/session';

/** Pick a mode, then pick goals. Used on first sign-in and from Settings. */
export function Onboarding() {
  const profile = useProfile();
  const { refreshProfile } = useSession();
  const navigate = useNavigate();
  const [step, setStep] = useState<'mode' | 'goals'>('mode');
  const [mode, setMode] = useState<ModeId | null>(profile.mode);
  const [goals, setGoals] = useState<ExpressionId[]>(profile.goals);
  const [saving, setSaving] = useState(false);

  function chooseMode(id: ModeId) {
    setMode(id);
    // Pre-tick the mode's suggestions only if the user has no goals yet.
    if (!goals.length) setGoals(MODE_BY_ID[id].suggestedGoals);
    setStep('goals');
  }

  function toggleGoal(id: ExpressionId) {
    setGoals((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  }

  async function save() {
    if (!mode || !goals.length) return;
    setSaving(true);
    await backend.updateProfile(profile.id, { mode, goals });
    await refreshProfile();
    navigate('/');
  }

  if (step === 'mode') {
    return (
      <section className="stack">
        <h1>How would you like to practise?</h1>
        <p className="muted">
          Each mode sets its own pace. Choose whichever feels right. You can change it any time in
          Settings.
        </p>
        <div className="grid">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={`card choice ${mode === m.id ? 'selected' : ''}`}
              onClick={() => chooseMode(m.id)}
            >
              <span className="choice-emoji" aria-hidden>
                {m.emoji}
              </span>
              <strong>{m.name}</strong>
              <span>{m.description}</span>
              <small className="muted">{m.forWhom}</small>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <h1>What would you like to work on?</h1>
      <p className="muted">
        Pick as many as you like. Sad, angry and scared are often the hardest, so they are marked as
        focus expressions.
      </p>
      <div className="grid">
        {EXPRESSIONS.map((e) => (
          <label key={e.id} className={`card choice ${goals.includes(e.id) ? 'selected' : ''}`}>
            <input type="checkbox" checked={goals.includes(e.id)} onChange={() => toggleGoal(e.id)} />
            <span className="choice-emoji" aria-hidden>
              {e.emoji}
            </span>
            <strong>{e.label}</strong>
            <span>{e.intro}</span>
            {e.focus && <small className="tag">Focus</small>}
          </label>
        ))}
      </div>
      <div className="row">
        <button onClick={() => setStep('mode')}>Back</button>
        <button className="primary" onClick={save} disabled={!goals.length || saving}>
          {saving ? 'Saving…' : 'Save my goals'}
        </button>
      </div>
    </section>
  );
}
