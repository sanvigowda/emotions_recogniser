// Developer page: runs only the face scanner, with no accounts or saving.
// Open /scanner.html while `npm run dev` is running.
import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bruno } from '../components/Bruno';
import { CameraView } from '../components/CameraView';
import {
  averageBlendshapes,
  confidenceLabel,
  EXPRESSIONS,
  scoreExpression,
  type Blendshapes,
} from '../face/expressions';
import { useFaceTracker } from '../face/useFaceTracker';
import '../styles.css';
import './scanner.css';
import { Tuning, type Recorder } from './Tuning';

const SMOOTHING = 0.25;

function Scanner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [faceVisible, setFaceVisible] = useState(false);
  const [shapes, setShapes] = useState<Blendshapes>({});
  const [baseline, setBaseline] = useState<Blendshapes | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [oneSided, setOneSided] = useState(false);
  const smoothed = useRef<Record<string, number>>({});
  const captureFrames = useRef<Blendshapes[] | null>(null);
  const recorder = useRef<Recorder>({ frames: null });

  const tracker = useFaceTracker((s, landmarks) => {
    setFaceVisible(!!s);
    drawPoints(canvasRef.current, landmarks);
    if (!s) return;
    recorder.current.frames?.push(s);
    if (captureFrames.current) {
      captureFrames.current.push(s);
      if (captureFrames.current.length >= 45) {
        setBaseline(averageBlendshapes(captureFrames.current));
        captureFrames.current = null;
        setCapturing(false);
      }
    }
    setShapes(s);
  });

  const zero: Blendshapes = {};
  const scores = EXPRESSIONS.map((def) => {
    const raw = scoreExpression(def, shapes, baseline ?? zero, { sensitivity: 1, oneSided }).score;
    const prev = smoothed.current[def.id] ?? 0;
    const value = prev + (raw - prev) * SMOOTHING;
    smoothed.current[def.id] = value;
    return { def, value };
  });

  const topMovements = Object.entries(shapes)
    .filter(([k]) => k !== '_neutral')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  return (
    <main className="page scanner">
      <header className="row scanner-head">
        <h1>Face scanner test</h1>
        <span className="muted">No account, nothing saved. Everything runs on this computer.</span>
      </header>

      <div className="practice">
        <div className="scanner-camera">
          <CameraView {...tracker} faceVisible={faceVisible} />
          <canvas ref={canvasRef} width={640} height={480} aria-hidden />
        </div>

        <div className="card stack">
          <div className="row">
            <button
              className="primary"
              disabled={!faceVisible || capturing}
              onClick={() => {
                captureFrames.current = [];
                setCapturing(true);
              }}
            >
              {capturing ? 'Hold still…' : baseline ? 'Reset resting face' : 'Set resting face'}
            </button>
            <label className="inline">
              <input type="checkbox" checked={oneSided} onChange={(e) => setOneSided(e.target.checked)} />
              Stronger side leads
            </label>
          </div>
          <p className="muted">
            {baseline
              ? 'Scores now measure change from your resting face.'
              : 'Relax your face and press "Set resting face" for scores relative to you.'}
          </p>

          <h2>Expressions</h2>
          {scores.map(({ def, value }) => (
            <div key={def.id} className="bar-row">
              <span className="with-icons">
                <Bruno expression={def.id} size={30} decorative /> {def.label}
              </span>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${value * 100}%` }} />
              </div>
              <small className="muted">
                {Math.round(value * 100)}% · {confidenceLabel(value)}
              </small>
            </div>
          ))}

          <h2>Strongest movements right now</h2>
          <div className="movements">
            {topMovements.map(([name, v]) => (
              <div key={name} className="bar-row small">
                <code>{name}</code>
                <div className="meter-track thin">
                  <div className="meter-fill" style={{ width: `${v * 100}%` }} />
                </div>
                <small className="muted">{v.toFixed(2)}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="tuning">
        <Tuning recorder={recorder} baseline={baseline} oneSided={oneSided} faceVisible={faceVisible} />
      </div>
    </main>
  );
}

/** Draws the tracked face points, mirrored to match the video. */
function drawPoints(
  canvas: HTMLCanvasElement | null,
  landmarks: { x: number; y: number }[] | null,
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!landmarks) return;
  ctx.fillStyle = 'rgba(141, 179, 220, 0.85)';
  for (const p of landmarks) {
    ctx.beginPath();
    ctx.arc((1 - p.x) * canvas.width, p.y * canvas.height, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Scanner />
  </StrictMode>,
);
