// Expression definitions and scoring.
//
// MediaPipe gives ~52 "blendshape" scores (0..1) per frame, one per facial
// movement (e.g. browInnerUp, mouthFrownLeft). Each expression is a weighted
// mix of movements. Every score is measured as *change from the user's own
// neutral baseline*, never against a "normal" face.
//
// Each expression starts from hand-set weights based on FACS action units.
// When scripts/tuning has fitted weights from a dataset, tuned-weights.json
// holds them and they replace the hand-set ones (see TUNING below).

import { MOVEMENTS } from './movements.ts';
import tuned from './tuned-weights.json' with { type: 'json' };

export type Blendshapes = Record<string, number>;

export type ExpressionId = 'happiness' | 'surprise' | 'sadness' | 'anger' | 'fear';

export interface Feature {
  /** Blendshape name. If `paired`, "Left" and "Right" are appended. */
  name: string;
  paired?: boolean;
  /** How much the movement typically rises above neutral when clearly shown. */
  full: number;
  weight: number;
  /** Plain-language cue shown when this movement is the weakest part. */
  cue: string;
  /** Short name shown next to the movement's live bar. */
  label: string;
  /** How to undo the movement; shown when a penalty is working against the expression. */
  relax?: string;
}

export interface ExpressionDef {
  id: ExpressionId;
  label: string;
  /** Fear, anger and sadness are the hardest to make and read. */
  focus: boolean;
  intro: string;
  /** What Bruno's face shows, from the character sheet. Shown as a hint. */
  lookFor: string;
  features: Feature[];
  /** Movements that count against this expression, e.g. jaw open for scared vs surprised. */
  penalties: Feature[];
  /**
   * The raw score that is shown as CALIBRATION_POINT, so every expression's
   * goal line means the same thing ("only ~1 in 20 other faces get here").
   * Set by tuning; faint-on-camera expressions like sad get a lower line.
   * Scores still run the full 0..100%.
   */
  rawLine: number;
}

/** The shown score each expression's `rawLine` maps to: Explore mode's goal line. */
export const CALIBRATION_POINT = 0.55;

/** Stretch raw scores so `rawLine` lands on CALIBRATION_POINT, keeping 0 at 0 and 1 at 1. */
function calibrate(raw: number, rawLine: number): number {
  const c = CALIBRATION_POINT;
  if (rawLine === c) return raw;
  return raw <= rawLine ? (raw * c) / rawLine : c + ((raw - rawLine) * (1 - c)) / (1 - rawLine);
}

type HandDef = Omit<ExpressionDef, 'penalties' | 'rawLine'>;

const HAND_TUNED: HandDef[] = [
  {
    id: 'happiness',
    label: 'Happy',
    focus: false,
    intro: 'A warm-up. Smile so your cheeks lift.',
    lookFor: 'Eyes curve up into smiles, cheeks lift, mouth opens wide.',
    features: [
      { name: 'mouthSmile', paired: true, full: 0.6, weight: 3, cue: 'Pull the corners of your mouth up and out', label: 'Smile' },
      { name: 'cheekSquint', paired: true, full: 0.35, weight: 1, cue: 'Let your cheeks rise toward your eyes', label: 'Cheeks up' },
    ],
  },
  {
    id: 'surprise',
    label: 'Surprised',
    focus: false,
    intro: 'A warm-up. Eyebrows high, mouth open.',
    lookFor: 'Brows shoot up, eyes open round, mouth drops into an O.',
    features: [
      { name: 'browInnerUp', full: 0.5, weight: 1.5, cue: 'Raise your eyebrows high', label: 'Brows up' },
      { name: 'browOuterUp', paired: true, full: 0.45, weight: 1.5, cue: 'Lift the outer ends of your eyebrows too', label: 'Outer brows up' },
      { name: 'eyeWide', paired: true, full: 0.35, weight: 1, cue: 'Open your eyes wide', label: 'Eyes wide' },
      { name: 'jawOpen', full: 0.45, weight: 2, cue: 'Let your jaw drop open', label: 'Jaw open' },
    ],
  },
  {
    id: 'sadness',
    label: 'Sad',
    focus: true,
    intro: 'Inner eyebrows up, mouth corners down.',
    lookFor: 'Inner brows rise, eyelids droop, mouth turns down.',
    features: [
      { name: 'browInnerUp', full: 0.4, weight: 2, cue: 'Lift the inner ends of your eyebrows, toward the middle', label: 'Inner brows up' },
      { name: 'mouthFrown', paired: true, full: 0.3, weight: 2.5, cue: 'Pull the corners of your mouth down', label: 'Mouth corners down' },
      { name: 'mouthShrugLower', full: 0.3, weight: 0.75, cue: 'Push your lower lip up a little', label: 'Lower lip up' },
    ],
  },
  {
    id: 'anger',
    label: 'Angry',
    focus: true,
    intro: 'Eyebrows down and together, lips pressed.',
    lookFor: 'Brows pull down into a V, eyelids lower, teeth clench.',
    features: [
      { name: 'browDown', paired: true, full: 0.45, weight: 2.5, cue: 'Pull your eyebrows down and together', label: 'Brows down' },
      { name: 'eyeSquint', paired: true, full: 0.35, weight: 1, cue: 'Narrow your eyes slightly', label: 'Eyes narrowed' },
      { name: 'mouthPress', paired: true, full: 0.35, weight: 1, cue: 'Press your lips together firmly', label: 'Lips pressed' },
      { name: 'noseSneer', paired: true, full: 0.3, weight: 0.75, cue: 'Tighten around your nose', label: 'Nose tight' },
    ],
  },
  {
    id: 'fear',
    label: 'Scared',
    focus: true,
    intro: 'Eyebrows up and tense, eyes wide, lips stretched back.',
    lookFor: 'Brows rise and pinch together, eyes go wide, mouth wobbles.',
    features: [
      { name: 'browInnerUp', full: 0.45, weight: 1.5, cue: 'Raise your eyebrows and pull them together', label: 'Brows up and in' },
      { name: 'browOuterUp', paired: true, full: 0.35, weight: 0.75, cue: 'Lift your whole brow', label: 'Whole brow up' },
      { name: 'eyeWide', paired: true, full: 0.35, weight: 2, cue: 'Open your eyes wide, showing the whites', label: 'Eyes wide' },
      { name: 'mouthStretch', paired: true, full: 0.3, weight: 1.5, cue: 'Stretch your lips back toward your ears', label: 'Lips stretched' },
      { name: 'jawOpen', full: 0.25, weight: 0.5, cue: 'Let your mouth open slightly', label: 'Mouth open' },
    ],
  },
];

// Tuning -----------------------------------------------------------------

interface TunedMovement {
  name: string;
  full: number;
  weight: number;
}
interface TunedFile {
  source: string | null;
  generatedAt: string | null;
  expressions: Partial<Record<ExpressionId, { features: TunedMovement[]; penalties: TunedMovement[]; rawLine?: number }>>;
}

const TUNING = tuned as TunedFile;

/** Where the current weights came from, e.g. "KDEF (70 people)" or "hand-set". */
export const SCORING_SOURCE = TUNING.source ?? 'hand-set';

function fromTuned(m: TunedMovement): Feature {
  const text = MOVEMENTS[m.name];
  if (!text) throw new Error(`tuned-weights.json uses unknown movement "${m.name}"`);
  return { name: m.name, paired: text.paired, full: m.full, weight: m.weight, cue: text.cue, label: text.label, relax: text.relax };
}

export const EXPRESSIONS: ExpressionDef[] = HAND_TUNED.map((def) => {
  const t = TUNING.expressions[def.id];
  return t
    ? { ...def, features: t.features.map(fromTuned), penalties: t.penalties.map(fromTuned), rawLine: t.rawLine ?? CALIBRATION_POINT }
    : { ...def, penalties: [], rawLine: CALIBRATION_POINT };
});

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
  /** Each movement's own 0..1 strength, in definition order. */
  parts: { label: string; value: number }[];
  /** Index into `parts` of the movement with the most room to grow, or -1. */
  weakest: number;
}

export function featureValue(shapes: Blendshapes, f: Pick<Feature, 'name' | 'paired'>, oneSided: boolean): number {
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
  let weakest: { gap: number; cue: string; index: number } | null = null;
  const parts: ScoreResult['parts'] = [];

  for (const [index, f] of def.features.entries()) {
    const delta = featureValue(current, f, opts.oneSided) - featureValue(baseline, f, opts.oneSided);
    const n = Math.min(1, Math.max(0, delta / (f.full * opts.sensitivity)));
    parts.push({ label: f.label, value: n });
    total += n * f.weight;
    weights += f.weight;
    const gap = (1 - n) * f.weight;
    if (n < 0.6 && (!weakest || gap > weakest.gap)) weakest = { gap, cue: f.cue, index };
  }

  // Penalties: movements that point to a different expression pull the score down.
  let strongestPenalty: { amount: number; cue: string } | null = null;
  for (const p of def.penalties) {
    const delta = featureValue(current, p, opts.oneSided) - featureValue(baseline, p, opts.oneSided);
    const n = Math.min(1, Math.max(0, delta / p.full));
    total -= n * p.weight;
    if (n > 0.5 && (!strongestPenalty || n * p.weight > strongestPenalty.amount)) {
      strongestPenalty = { amount: n * p.weight, cue: p.relax ?? p.cue };
    }
  }

  return {
    score: weights ? calibrate(Math.max(0, total) / weights, def.rawLine) : 0,
    weakestCue: strongestPenalty?.cue ?? weakest?.cue ?? null,
    parts,
    weakest: strongestPenalty ? -1 : (weakest?.index ?? -1),
  };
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
