// Tuning panel for the scanner page. Records a short sample of each
// expression, shows how every expression scored on each sample, and lets the
// developer download the raw movement numbers to tune src/face/expressions.ts.
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Bruno } from '../components/Bruno';
import { Icon } from '../components/Icon';
import {
  averageBlendshapes,
  EXPRESSIONS,
  scoreExpression,
  type Blendshapes,
  type ExpressionId,
} from '../face/expressions';

type SampleId = ExpressionId | 'neutral';

const SAMPLES: { id: SampleId; label: string }[] = [
  { id: 'neutral', label: 'Resting' },
  ...EXPRESSIONS.map((e) => ({ id: e.id as SampleId, label: e.label })),
];

const COUNTDOWN_S = 3;
const RECORD_MS = 2000;

export interface Recorder {
  /** Frames are pushed here by the scanner while recording. */
  frames: Blendshapes[] | null;
}

interface Props {
  recorder: MutableRefObject<Recorder>;
  baseline: Blendshapes | null;
  oneSided: boolean;
  faceVisible: boolean;
}

export function Tuning({ recorder, baseline, oneSided, faceVisible }: Props) {
  const [samples, setSamples] = useState<Partial<Record<SampleId, Blendshapes[]>>>({});
  const [active, setActive] = useState<{ id: SampleId; stage: 'countdown' | 'recording'; n: number } | null>(
    null,
  );
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function record(id: SampleId) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    for (let i = 0; i < COUNTDOWN_S; i++) {
      timers.current.push(
        window.setTimeout(() => setActive({ id, stage: 'countdown', n: COUNTDOWN_S - i }), i * 1000),
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        recorder.current.frames = [];
        setActive({ id, stage: 'recording', n: 0 });
      }, COUNTDOWN_S * 1000),
    );
    timers.current.push(
      window.setTimeout(() => {
        const frames = recorder.current.frames ?? [];
        recorder.current.frames = null;
        setActive(null);
        if (frames.length) setSamples((s) => ({ ...s, [id]: frames }));
      }, COUNTDOWN_S * 1000 + RECORD_MS),
    );
  }

  function download() {
    const data = {
      recordedAt: new Date().toISOString(),
      oneSided,
      baseline,
      samples,
    };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'faceplay-samples.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const recorded = SAMPLES.filter((s) => samples[s.id]);

  return (
    <div className="card stack">
      <h2>Tuning: record each expression</h2>
      <p className="muted">
        Set your resting face first. Then press each button and, after the countdown, hold that
        expression for 2 seconds. The table shows how every expression scored on each recording.
      </p>
      <div className="row">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            onClick={() => record(s.id)}
            disabled={!!active || !baseline || !faceVisible}
            className={samples[s.id] ? 'done' : ''}
          >
            <Bruno expression={s.id} size={26} decorative /> {s.label}
            {samples[s.id] && <Icon name="check" size={18} label="recorded" />}
          </button>
        ))}
      </div>
      {active && (
        <p className="big" role="status">
          {active.stage === 'countdown'
            ? `Get ready to look ${SAMPLES.find((s) => s.id === active.id)!.label.toLowerCase()}… ${active.n}`
            : 'Hold it!'}
        </p>
      )}

      {recorded.length > 0 && baseline && (
        <>
          <table className="progress-table matrix">
            <thead>
              <tr>
                <th>You made</th>
                {EXPRESSIONS.map((e) => (
                  <th key={e.id} title={e.label}>
                    <Bruno expression={e.id} size={30} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recorded.map((s) => {
                const avg = averageBlendshapes(samples[s.id]!);
                return (
                  <tr key={s.id}>
                    <td className="with-icons">
                      <Bruno expression={s.id} size={26} decorative /> {s.label}
                    </td>
                    {EXPRESSIONS.map((e) => {
                      const v = scoreExpression(e, avg, baseline, { sensitivity: 1, oneSided }).score;
                      const target = e.id === s.id;
                      return (
                        <td
                          key={e.id}
                          className={target ? 'target' : v >= 0.45 ? 'clash' : ''}
                          style={{ '--v': v } as React.CSSProperties}
                        >
                          {Math.round(v * 100)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted">
            Outlined cells are the expression you were making; those should be high. Red cells are
            other expressions scoring 45 or more on the same face, which means they get confused.
          </p>
          <button className="primary" onClick={download}>
            Download samples for tuning
          </button>
        </>
      )}
    </div>
  );
}
