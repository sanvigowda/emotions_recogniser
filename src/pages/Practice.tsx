import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CameraView } from '../components/CameraView';
import { ScoreMeter } from '../components/ScoreMeter';
import { MODE_BY_ID } from '../config/modes';
import { newlyEarned, type StickerDef } from '../config/stickers';
import { loadBaseline } from '../face/baseline';
import { EXPRESSION_BY_ID, scoreExpression, type ExpressionId } from '../face/expressions';
import { useFaceTracker } from '../face/useFaceTracker';
import { backend } from '../lib/backend';
import { useProfile } from '../lib/session';

const SMOOTHING = 0.25; // exponential smoothing so the meter doesn't jitter
const CUE_INTERVAL_MS = 1200; // change the hint slowly to avoid distraction
const SESSION_KEY = 'faceplay:session-started';

type Phase = 'intro' | 'live' | 'saving' | 'result';
interface Result {
  success: boolean;
  peak: number;
  stickers: StickerDef[];
}

function minutesPractising(): number {
  let start = Number(sessionStorage.getItem(SESSION_KEY));
  if (!start) {
    start = Date.now();
    sessionStorage.setItem(SESSION_KEY, String(start));
  }
  return (Date.now() - start) / 60000;
}

export function Practice() {
  const { expression } = useParams<{ expression: ExpressionId }>();
  const profile = useProfile();
  const navigate = useNavigate();
  const baseline = loadBaseline(profile.id);
  const def = expression ? EXPRESSION_BY_ID[expression] : undefined;
  const mode = MODE_BY_ID[profile.mode!];

  const [phase, setPhase] = useState<Phase>(mode.explicitSteps ? 'intro' : 'live');
  const [faceVisible, setFaceVisible] = useState(false);
  const [score, setScore] = useState(0);
  const [hold, setHold] = useState(0);
  const [cue, setCue] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [needsRest, setNeedsRest] = useState(false);

  const live = useRef({ active: false, smoothed: 0, peak: 0, holdStart: 0, lastCueAt: 0 });

  useEffect(() => {
    live.current.active = phase === 'live';
  }, [phase]);

  useEffect(() => {
    setNeedsRest(minutesPractising() >= mode.restAfterMin);
  }, [mode.restAfterMin, phase]);

  const tracker = useFaceTracker((shapes) => {
    setFaceVisible(!!shapes);
    const s = live.current;
    if (!s.active || !def || !baseline) return;
    if (!shapes) {
      s.holdStart = 0;
      setHold(0);
      return;
    }

    const r = scoreExpression(def, shapes, baseline.shapes, {
      sensitivity: mode.sensitivity,
      oneSided: mode.oneSided,
    });
    s.smoothed += (r.score - s.smoothed) * SMOOTHING;
    s.peak = Math.max(s.peak, s.smoothed);
    setScore(s.smoothed);

    const now = performance.now();
    if (now - s.lastCueAt > CUE_INTERVAL_MS) {
      s.lastCueAt = now;
      setCue(r.weakestCue);
    }

    if (s.smoothed >= mode.threshold) {
      if (!s.holdStart) s.holdStart = now;
      const h = Math.min(1, (now - s.holdStart) / mode.holdMs);
      setHold(h);
      if (h >= 1) finish(true);
    } else {
      s.holdStart = 0;
      setHold(0);
    }
  });

  async function finish(success: boolean) {
    const s = live.current;
    if (!s.active || !def) return;
    s.active = false;
    setPhase('saving');

    let stickers: StickerDef[] = [];
    if (s.peak > 0.01) {
      await backend.addAttempt({
        userId: profile.id,
        expression: def.id,
        mode: mode.id,
        peakScore: Math.min(1, s.peak),
        success,
      });
      const [attempts, owned] = await Promise.all([
        backend.listAttempts(profile.id),
        backend.listStickers(profile.id),
      ]);
      stickers = newlyEarned(attempts, new Set(owned.map((o) => o.stickerId)));
      await backend.awardStickers(
        profile.id,
        stickers.map((x) => x.id),
      );
    }
    setResult({ success, peak: s.peak, stickers });
    setPhase('result');
  }

  function again() {
    live.current = { active: false, smoothed: 0, peak: 0, holdStart: 0, lastCueAt: 0 };
    setScore(0);
    setHold(0);
    setResult(null);
    setPhase(mode.explicitSteps ? 'intro' : 'live');
  }

  if (!def) return <Navigate to="/" replace />;
  if (!baseline) return <Navigate to={`/calibrate?next=/practice/${def.id}`} replace />;

  const goals = profile.goals;
  const nextGoal = goals[(goals.indexOf(def.id) + 1) % goals.length];

  return (
    <section className="practice">
      <CameraView {...tracker} faceVisible={faceVisible} />

      <div className="card stack">
        <h1>
          <span aria-hidden>{def.emoji}</span> {def.label}
        </h1>

        {needsRest && phase !== 'result' && (
          <p className="notice">
            You've been practising for a while. A short break can help your face muscles. Carry on
            whenever you're ready.
          </p>
        )}

        {phase === 'intro' && (
          <>
            <p>Try these movements, one at a time:</p>
            <ol className="steps">
              {def.features.map((f) => (
                <li key={f.name}>{f.cue}</li>
              ))}
            </ol>
            <p className="muted">There's no time limit. Take as long as you need.</p>
            <button className="primary" onClick={() => setPhase('live')}>
              I'm ready
            </button>
          </>
        )}

        {(phase === 'live' || phase === 'saving') && (
          <>
            <p>{def.intro}</p>
            <ScoreMeter score={score} threshold={mode.threshold} hold={hold} />
            <p className="cue" aria-live="polite">
              {cue ? `Try: ${cue}` : faceVisible ? 'Looking good, keep going' : ''}
            </p>
            <button onClick={() => finish(false)} disabled={phase === 'saving'}>
              I'm done with this one
            </button>
          </>
        )}

        {phase === 'result' && result && (
          <>
            {result.success ? (
              <p className="big">Nice work! We saw your {def.label.toLowerCase()} face clearly.</p>
            ) : (
              <p className="big">Thanks for practising. Every try helps.</p>
            )}
            <p className="muted">
              Strongest moment: {Math.round(result.peak * 100)}%, compared with your resting face.
            </p>
            {result.stickers.length > 0 && (
              <div className="new-stickers">
                <p>New sticker{result.stickers.length > 1 ? 's' : ''} for your book:</p>
                <div className="row">
                  {result.stickers.map((s) => (
                    <div key={s.id} className="sticker earned">
                      <span aria-hidden>{s.emoji}</span>
                      <small>{s.name}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="row">
              <button onClick={again}>Try again</button>
              {nextGoal !== def.id && (
                <button className="primary" onClick={() => navigate(`/practice/${nextGoal}`)}>
                  Next: {EXPRESSION_BY_ID[nextGoal].label}
                </button>
              )}
              <Link className="button" to="/">
                Finish
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
