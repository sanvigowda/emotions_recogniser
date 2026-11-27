import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Bruno } from '../components/Bruno';
import { CameraView } from '../components/CameraView';
import { Icon } from '../components/Icon';
import { StickerFace } from '../components/StickerFace';
import { ScoreMeter } from '../components/ScoreMeter';
import { MODE_BY_ID } from '../config/modes';
import {
  newlyEarned,
  outlineUpgrades,
  tierFor,
  type StickerDef,
  type StickerTier,
} from '../config/stickers';
import { loadBaseline } from '../face/baseline';
import { EXPRESSION_BY_ID, scoreExpression, type ExpressionId } from '../face/expressions';
import { useFaceTracker } from '../face/useFaceTracker';
import { backend } from '../lib/backend';
import { progressFor } from '../lib/progress';
import { useProfile } from '../lib/session';

const SMOOTHING = 0.25; // exponential smoothing so the meter doesn't jitter
const CUE_INTERVAL_MS = 1200; // change the hint slowly to avoid distraction
const SESSION_KEY = 'faceplay:session-started';

type Phase = 'intro' | 'live' | 'saving' | 'result';
interface Result {
  success: boolean;
  peak: number;
  stickers: { sticker: StickerDef; tier: StickerTier }[];
  upgrades: { sticker: StickerDef; tier: StickerTier }[];
}

function minutesPractising(): number {
  let start = Number(sessionStorage.getItem(SESSION_KEY));
  if (!start) {
    start = Date.now();
    sessionStorage.setItem(SESSION_KEY, String(start));
  }
  return (Date.now() - start) / 60000;
}

const freshLive = () => ({ active: false, smoothed: 0, parts: [] as number[], peak: 0, holdStart: 0, lastCueAt: 0 });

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
  const [parts, setParts] = useState<number[]>([]);
  const [weakest, setWeakest] = useState(-1);
  const [best, setBest] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [needsRest, setNeedsRest] = useState(false);

  const live = useRef(freshLive());

  useEffect(() => {
    live.current.active = phase === 'live';
  }, [phase]);

  useEffect(() => {
    setNeedsRest(minutesPractising() >= mode.restAfterMin);
  }, [mode.restAfterMin, phase]);

  // Personal best for this expression, refreshed after each attempt.
  useEffect(() => {
    if (def) backend.listAttempts(profile.id).then((a) => setBest(progressFor(a, def.id).best));
  }, [profile.id, def, phase]);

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
    s.parts = r.parts.map((p, i) => {
      const prev = s.parts[i] ?? 0;
      return prev + (p.value - prev) * SMOOTHING;
    });
    s.peak = Math.max(s.peak, s.smoothed);
    setScore(s.smoothed);
    setParts(s.parts);

    const now = performance.now();
    if (now - s.lastCueAt > CUE_INTERVAL_MS) {
      s.lastCueAt = now;
      setCue(r.weakestCue);
      setWeakest(r.weakest);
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

    let stickers: Result['stickers'] = [];
    let upgrades: Result['upgrades'] = [];
    if (s.peak > 0.01) {
      const saved = await backend.addAttempt({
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
      const ownedIds = new Set(owned.map((o) => o.stickerId));
      const earnedNow = newlyEarned(attempts, ownedIds);
      await backend.awardStickers(
        profile.id,
        earnedNow.map((x) => x.id),
      );
      stickers = earnedNow.map((sticker) => ({ sticker, tier: tierFor(sticker, attempts) }));
      const before = attempts.filter((a) => a.id !== saved.id);
      upgrades = outlineUpgrades(before, attempts, ownedIds);
    }
    setResult({ success, peak: s.peak, stickers, upgrades });
    setPhase('result');
  }

  function again() {
    live.current = freshLive();
    setScore(0);
    setHold(0);
    setParts([]);
    setWeakest(-1);
    setCue(null);
    setResult(null);
    setPhase(mode.explicitSteps ? 'intro' : 'live');
  }

  if (!def) return <Navigate to="/" replace />;
  if (!baseline) return <Navigate to={`/calibrate?next=/practice/${def.id}`} replace />;

  const goals = profile.goals;
  const nextGoal = goals[(goals.indexOf(def.id) + 1) % goals.length];
  const holdSeconds = mode.holdMs / 1000;

  return (
    <section className="practice">
      <CameraView {...tracker} faceVisible={faceVisible} />

      <div className="card practice-panel">
        <div className="target">
          <Bruno
            expression={phase === 'result' && result?.success ? 'happiness' : def.id}
            size={92}
            ring="#efe3c6"
          />
          <div>
            <h1>{def.label}</h1>
            <p className="muted small">
              {mode.name} mode · goal line {Math.round(mode.threshold * 100)}%
            </p>
          </div>
        </div>

        {phase !== 'result' && (
          <p className="look-for">
            <b>Look at Bruno: </b>
            {def.lookFor}
          </p>
        )}

        {needsRest && phase !== 'result' && (
          <p className="notice">
            You've been practising for a while. A short break can help your face muscles. Carry on
            whenever you're ready.
          </p>
        )}

        {phase === 'intro' && (
          <>
            <div className="panel-section">
              <h2 className="panel-label">Try these, one at a time</h2>
              <ol className="steps">
                {def.features.map((f) => (
                  <li key={f.name}>{f.cue}</li>
                ))}
              </ol>
            </div>
            <div className="panel-foot">
              <span className="muted small">No time limit. Take as long as you need.</span>
              <button className="primary" onClick={() => setPhase('live')}>
                I'm ready
              </button>
            </div>
          </>
        )}

        {(phase === 'live' || phase === 'saving') && (
          <>
            <ScoreMeter score={score} threshold={mode.threshold} hold={hold} holdSeconds={holdSeconds} />

            <div className="panel-section">
              <h2 className="panel-label">Movements</h2>
              <ul className="movements-list">
                {def.features.map((f, i) => (
                  <li key={f.name} className={i === weakest && faceVisible ? 'weak' : ''}>
                    <span>{f.label}</span>
                    <span className="mini-meter" aria-hidden>
                      <span style={{ width: `${Math.round((parts[i] ?? 0) * 100)}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="cue" aria-live="polite">
                {!faceVisible
                  ? 'Waiting to see your face…'
                  : cue
                    ? `Try: ${cue}`
                    : 'Every movement is showing. Keep holding!'}
              </p>
            </div>

            <div className="panel-foot">
              <span className="muted small">
                {best !== null ? `Your best: ${best}%` : 'Your first try!'}
              </span>
              <button onClick={() => finish(false)} disabled={phase === 'saving'}>
                I'm done with this one
              </button>
            </div>
          </>
        )}

        {phase === 'result' && result && (
          <>
            {result.success ? (
              <p className="big with-icons">
                <Icon name="sparkle" size={30} />
                Nice work! We saw your {def.label.toLowerCase()} face clearly.
              </p>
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
                  {result.stickers.map(({ sticker, tier }) => (
                    <div key={sticker.id} className="sticker earned">
                      <StickerFace sticker={sticker} tier={tier.level} />
                      <strong>{sticker.name}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.upgrades.length > 0 && (
              <div className="new-stickers upgrades">
                <p>Your effort is showing! New outline{result.upgrades.length > 1 ? 's' : ''}:</p>
                <div className="row">
                  {result.upgrades.map(({ sticker, tier }) => (
                    <div key={sticker.id} className="sticker earned">
                      <StickerFace sticker={sticker} tier={tier.level} />
                      <strong>{sticker.name}</strong>
                      <span className="tier-name">{tier.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="panel-foot">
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
