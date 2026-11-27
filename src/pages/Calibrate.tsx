import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bruno } from '../components/Bruno';
import { CameraView } from '../components/CameraView';
import { saveBaseline } from '../face/baseline';
import { averageBlendshapes, type Blendshapes } from '../face/expressions';
import { useFaceTracker } from '../face/useFaceTracker';
import { useProfile } from '../lib/session';

const CAPTURE_MS = 3000;
const MIN_FRAMES = 20;

/** Captures the user's relaxed face so scores measure change from it. */
export function Calibrate() {
  const profile = useProfile();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/';

  const [faceVisible, setFaceVisible] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'capturing' | 'done' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const frames = useRef<Blendshapes[]>([]);
  const startedAt = useRef(0);
  // A ref, not state, so frames arriving before the next render see the change.
  const capturing = useRef(false);

  const tracker = useFaceTracker((shapes) => {
    setFaceVisible(!!shapes);
    if (!capturing.current) return;
    if (shapes) frames.current.push(shapes);
    const elapsed = performance.now() - startedAt.current;
    setProgress(Math.min(1, elapsed / CAPTURE_MS));
    if (elapsed >= CAPTURE_MS) {
      capturing.current = false;
      if (frames.current.length >= MIN_FRAMES) {
        saveBaseline(profile.id, averageBlendshapes(frames.current));
        setPhase('done');
      } else {
        setPhase('failed');
      }
    }
  });

  function start() {
    frames.current = [];
    startedAt.current = performance.now();
    setProgress(0);
    capturing.current = true;
    setPhase('capturing');
  }

  return (
    <section className="practice">
      <CameraView {...tracker} faceVisible={faceVisible} />
      <div className="card practice-panel">
        <div className="target">
          <Bruno expression={phase === 'done' ? 'happiness' : 'neutral'} size={96} ring="#efe3c6" />
          <h1>Resting face</h1>
        </div>
        <p className="look-for">
          <b>Look at Bruno: </b>brows level, relaxed eyelids, mouth in a flat line.
        </p>
        {phase === 'idle' && (
          <>
            <ol className="steps">
              <li>Sit so your whole face is in the picture, with light in front of you.</li>
              <li>Relax your face. No need to smile.</li>
              <li>Look at the camera for 3 seconds.</li>
            </ol>
            <button
              className="primary"
              onClick={start}
              disabled={tracker.status !== 'ready' || !faceVisible}
            >
              I'm ready
            </button>
          </>
        )}
        {phase === 'capturing' && (
          <>
            <p>Keep your face relaxed…</p>
            <div className="hold">
              <div className="hold-fill" style={{ width: `${progress * 100}%` }} />
            </div>
          </>
        )}
        {phase === 'done' && (
          <>
            <p>All set. Your scores will now be measured against your own resting face.</p>
            <button className="primary" onClick={() => navigate(next)}>
              Continue
            </button>
          </>
        )}
        {phase === 'failed' && (
          <>
            <p>We could not see your face clearly enough. Try moving closer or adding more light.</p>
            <button className="primary" onClick={start}>
              Try again
            </button>
          </>
        )}
      </div>
    </section>
  );
}
