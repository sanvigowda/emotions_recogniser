// Expression definitions and scoring.
//
// MediaPipe gives ~52 "blendshape" scores (0..1) per frame, one per facial
// movement (e.g. browInnerUp, mouthFrownLeft). Each expression is a weighted
// mix of movements. Every score is measured as *change from the user's own
// neutral baseline*, never against a "normal" face.
//
// The weights are heuristic starting points based on FACS action units. They
// are meant to be tuned with real users.

export type Blendshapes = Record<string, number>;

export type ExpressionId = 'happiness' | 'surprise' | 'sadness' | 'anger' | 'fear';

interface Feature {
  /** Blendshape name. If `paired`, "Left" and "Right" are appended. */
  name: string;
  paired?: boolean;
  /** How much the movement typically rises above neutral when clearly shown. */
  full: number;
  weight: number;
  /** Plain-language cue shown when this movement is the weakest part. */
  cue: string;
}

export interface ExpressionDef {
  id: ExpressionId;
  label: string;
  emoji: string;
  /** Fear, anger and sadness are the hardest to make and read. */
  focus: boolean;
  intro: string;
  features: Feature[];
}

export const EXPRESSIONS: ExpressionDef[] = [
  {
    id: 'happiness',
    label: 'Happy',
    emoji: '😊',
    focus: false,
    intro: 'A warm-up. Smile so your cheeks lift.',
    features: [
      { name: 'mouthSmile', paired: true, full: 0.6, weight: 3, cue: 'Pull the corners of your mouth up and out' },
      { name: 'cheekSquint', paired: true, full: 0.35, weight: 1, cue: 'Let your cheeks rise toward your eyes' },
    ],
  },
  {
    id: 'surprise',
    label: 'Surprised',
    emoji: '😮',
    focus: false,
    intro: 'A warm-up. Eyebrows high, mouth open.',
    features: [
      { name: 'browInnerUp', full: 0.5, weight: 1.5, cue: 'Raise your eyebrows high' },
      { name: 'browOuterUp', paired: true, full: 0.45, weight: 1.5, cue: 'Lift the outer ends of your eyebrows too' },
      { name: 'eyeWide', paired: true, full: 0.35, weight: 1, cue: 'Open your eyes wide' },
      { name: 'jawOpen', full: 0.45, weight: 2, cue: 'Let your jaw drop open' },
    ],
  },
  {
    id: 'sadness',
    label: 'Sad',
    emoji: '😢',
    focus: true,
    intro: 'Inner eyebrows up, mouth corners down.',
    features: [
      { name: 'browInnerUp', full: 0.4, weight: 2, cue: 'Lift the inner ends of your eyebrows, toward the middle' },
      { name: 'mouthFrown', paired: true, full: 0.3, weight: 2.5, cue: 'Pull the corners of your mouth down' },
      { name: 'mouthShrugLower', full: 0.3, weight: 0.75, cue: 'Push your lower lip up a little' },
    ],
  },
  {
    id: 'anger',
    label: 'Angry',
    emoji: '😠',
    focus: true,
    intro: 'Eyebrows down and together, lips pressed.',
    features: [
      { name: 'browDown', paired: true, full: 0.45, weight: 2.5, cue: 'Pull your eyebrows down and together' },
      { name: 'eyeSquint', paired: true, full: 0.35, weight: 1, cue: 'Narrow your eyes slightly' },
      { name: 'mouthPress', paired: true, full: 0.35, weight: 1, cue: 'Press your lips together firmly' },
      { name: 'noseSneer', paired: true, full: 0.3, weight: 0.75, cue: 'Tighten around your nose' },
    ],
  },
  {
    id: 'fear',
    label: 'Scared',
    emoji: '😨',
    focus: true,
    intro: 'Eyebrows up and tense, eyes wide, lips stretched back.',
    features: [
      { name: 'browInnerUp', full: 0.45, weight: 1.5, cue: 'Raise your eyebrows and pull them together' },
      { name: 'browOuterUp', paired: true, full: 0.35, weight: 0.75, cue: 'Lift your whole brow' },
      { name: 'eyeWide', paired: true, full: 0.35, weight: 2, cue: 'Open your eyes wide, showing the whites' },
      { name: 'mouthStretch', paired: true, full: 0.3, weight: 1.5, cue: 'Stretch your lips back toward your ears' },
      { name: 'jawOpen', full: 0.25, weight: 0.5, cue: 'Let your mouth open slightly' },
    ],
  },
];

export const EXPRESSION_BY_ID = Object.fromEntries(EXPRESSIONS.map((e) => [e.id, e])) as Record<
  ExpressionId,
  ExpressionDef
>;

export interface ScoreOptions {
  /** <1 makes scoring easier (a smaller movement counts as "full"). */
  sensitivity: number;
  /** Score each paired movement by its stronger side (helps with facial palsy). */
  oneSided: boolean;
}

export interface ScoreResult {
  /** 0..1 overall strength of the expression relative to baseline. */
  score: number;
  /** Cue for the movement with the most room to grow, if any. */
  weakestCue: string | null;
}

function featureValue(shapes: Blendshapes, f: Feature, oneSided: boolean): number {
  if (!f.paired) return shapes[f.name] ?? 0;
  const l = shapes[`${f.name}Left`] ?? 0;
  const r = shapes[`${f.name}Right`] ?? 0;
  return oneSided ? Math.max(l, r) : (l + r) / 2;
}

export function scoreExpression(
  def: ExpressionDef,
  current: Blendshapes,
  baseline: Blendshapes,
  opts: ScoreOptions,
): ScoreResult {
  let total = 0;
  let weights = 0;
  let weakest: { gap: number; cue: string } | null = null;

  for (const f of def.features) {
    const delta = featureValue(current, f, opts.oneSided) - featureValue(baseline, f, opts.oneSided);
    const n = Math.min(1, Math.max(0, delta / (f.full * opts.sensitivity)));
    total += n * f.weight;
    weights += f.weight;
    const gap = (1 - n) * f.weight;
    if (n < 0.6 && (!weakest || gap > weakest.gap)) weakest = { gap, cue: f.cue };
  }

  return { score: weights ? total / weights : 0, weakestCue: weakest?.cue ?? null };
}

/** Plain-language confidence band. We describe what we see, not a verdict. */
export function confidenceLabel(score: number): string {
  if (score < 0.2) return 'Not seeing it yet';
  if (score < 0.45) return 'Seeing a little';
  if (score < 0.7) return 'Seeing it fairly clearly';
  return 'Seeing it very clearly';
}

/** Average a set of frames into one neutral baseline. */
export function averageBlendshapes(frames: Blendshapes[]): Blendshapes {
  const sum: Blendshapes = {};
  for (const frame of frames) {
    for (const [k, v] of Object.entries(frame)) sum[k] = (sum[k] ?? 0) + v;
  }
  for (const k of Object.keys(sum)) sum[k] /= frames.length;
  return sum;
}
