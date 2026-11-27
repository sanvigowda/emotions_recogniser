// Fits expression weights from extracted KDEF blendshapes.
//
//   npm run tuning:fit              # report only
//   npm run tuning:fit -- --apply   # also write src/face/tuned-weights.json
//   npm run tuning:fit -- --samples faceplay-samples.json   # add our own recordings
//
// Every expression photo is compared with the same person's neutral photo
// (same session and angle), exactly like the app compares a learner with
// their own resting face. Accuracy is measured on people the fit never saw
// (5-fold cross-validation split by person), and compared with the scoring
// the app uses today.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import {
  CALIBRATION_POINT,
  EXPRESSIONS,
  featureValue,
  scoreExpression,
  SCORING_SOURCE,
  type Blendshapes,
  type ExpressionDef,
  type ExpressionId,
  type Feature,
} from '../../src/face/expressions.ts';
import { MOVEMENTS } from '../../src/face/movements.ts';

const { values: args } = parseArgs({
  options: {
    data: { type: 'string', default: 'scripts/tuning/out/kdef-blendshapes.json' },
    samples: { type: 'string', multiple: true, default: [] },
    apply: { type: 'boolean', default: false },
    threshold: { type: 'string', default: '0.55' }, // keep equal to CALIBRATION_POINT
  },
});
const THRESHOLD = Number(args.threshold);

type Label = ExpressionId | 'disgust' | 'neutral';
interface Sample {
  person: string;
  label: Label;
  shapes: Blendshapes;
  baseline: Blendshapes;
}

const APP_IDS = EXPRESSIONS.map((e) => e.id);
const CODE: Record<string, Label> = {
  HA: 'happiness',
  SU: 'surprise',
  SA: 'sadness',
  AN: 'anger',
  AF: 'fear',
  DI: 'disgust',
};

// Load samples -----------------------------------------------------------------

interface KdefRecord {
  session: string;
  person: string;
  expression: string;
  angle: string;
  shapes: Blendshapes | null;
}

function loadKdef(path: string): Sample[] {
  const { records } = JSON.parse(readFileSync(path, 'utf8')) as { records: KdefRecord[] };
  const neutral = new Map<string, Blendshapes>();
  for (const r of records) {
    if (r.expression === 'NE' && r.shapes) neutral.set(`${r.person}${r.session}${r.angle}`, r.shapes);
  }
  const out: Sample[] = [];
  for (const r of records) {
    const baseline = neutral.get(`${r.person}${r.session}${r.angle}`);
    if (!r.shapes || !baseline) continue;
    if (r.expression === 'NE') {
      // Resting face on the other day, against this day's baseline: checks
      // that ordinary day-to-day variation does not score as an expression.
      if (r.session !== 'B') continue;
      const other = neutral.get(`${r.person}A${r.angle}`);
      if (other) out.push({ person: r.person, label: 'neutral', shapes: r.shapes, baseline: other });
      continue;
    }
    out.push({ person: r.person, label: CODE[r.expression], shapes: r.shapes, baseline });
  }
  return out;
}

/** Recordings saved from the tuning panel on /scanner.html. */
function loadOwn(path: string, index: number): Sample[] {
  const file = JSON.parse(readFileSync(path, 'utf8')) as {
    baseline: Blendshapes;
    samples: Partial<Record<Label, Blendshapes[]>>;
  };
  const avg = (frames: Blendshapes[]) => {
    const sum: Blendshapes = {};
    for (const f of frames) for (const [k, v] of Object.entries(f)) sum[k] = (sum[k] ?? 0) + v / frames.length;
    return sum;
  };
  return Object.entries(file.samples).flatMap(([label, frames]) =>
    frames?.length ? [{ person: `own${index}`, label: label as Label, shapes: avg(frames), baseline: file.baseline }] : [],
  );
}

if (!existsSync(args.data)) {
  console.error(`No extracted data at ${args.data}. Run "npm run tuning:extract" first.`);
  process.exit(1);
}
const samples = [...loadKdef(args.data), ...args.samples.flatMap((p, i) => loadOwn(p, i + 1))];
const people = [...new Set(samples.map((s) => s.person))].sort();

// Fitting ----------------------------------------------------------------------

const MOVEMENT_NAMES = Object.keys(MOVEMENTS);
const delta = (s: Sample, name: string) => {
  const f = { name, paired: MOVEMENTS[name].paired };
  return featureValue(s.shapes, f, false) - featureValue(s.baseline, f, false);
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const variance = (xs: number[]) => {
  const m = mean(xs);
  return mean(xs.map((x) => (x - m) ** 2));
};
const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
};
const round = (x: number, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** How far apart two groups are, in pooled standard deviations (Cohen's d). */
function separation(a: number[], b: number[]) {
  return (mean(a) - mean(b)) / Math.sqrt((variance(a) + variance(b)) / 2 + 1e-4);
}

interface Tuned {
  features: { name: string; full: number; weight: number }[];
  penalties: { name: string; full: number; weight: number }[];
  rawLine: number;
}

// Movements each expression may be built from, following FACS action units
// and Bruno's character sheet. Without this the fit picks movements that only
// correlate in posed photos (e.g. "lips pressed" for happy, from toothy
// smiles), which would turn into nonsense tips for learners. Penalties may
// still use any movement.
const CANDIDATES: Record<ExpressionId, string[]> = {
  happiness: ['mouthSmile', 'cheekSquint', 'eyeSquint', 'jawOpen', 'mouthLowerDown', 'mouthUpperUp'],
  surprise: ['browInnerUp', 'browOuterUp', 'eyeWide', 'jawOpen', 'mouthFunnel', 'mouthLowerDown'],
  sadness: ['browInnerUp', 'mouthFrown', 'mouthShrugLower', 'eyeBlink', 'browDown', 'mouthPress'],
  anger: ['browDown', 'eyeSquint', 'eyeWide', 'mouthPress', 'noseSneer', 'mouthUpperUp'],
  fear: ['browInnerUp', 'browOuterUp', 'eyeWide', 'mouthStretch', 'jawOpen', 'mouthLowerDown', 'browDown'],
};

/** Share of other faces allowed to reach the goal line when setting each gain. */
const FALSE_ALARM_TARGET = 0.05;
const MAX_FEATURES = 5;
const MAX_PENALTIES = 2;

function fitExpression(target: ExpressionId, train: Sample[]): Tuned {
  const mine = train.filter((s) => s.label === target);
  const others = train.filter((s) => s.label !== target);

  // "Full" = how far the movement rises in a typical clear example (median).
  const fullFor = (group: Sample[], name: string) =>
    Math.min(1, Math.max(0.05, quantile(group.map((s) => delta(s, name)), 0.5)));
  const norm = (s: Sample, name: string, full: number) => clamp01(delta(s, name) / full);

  const ranked = CANDIDATES[target].map((name) => {
    const full = fullFor(mine, name);
    const d = separation(
      mine.map((s) => norm(s, name, full)),
      others.map((s) => norm(s, name, full)),
    );
    return { name, full, d };
  }).sort((a, b) => b.d - a.d);

  let chosen = ranked.filter((r) => r.d >= 0.5).slice(0, MAX_FEATURES);
  if (chosen.length < 2) chosen = ranked.slice(0, 2);
  const features = chosen.map((r) => ({ name: r.name, full: round(r.full), weight: round(r.d, 2) }));

  // Penalties: movements that mark the look-alike expression most often
  // mistaken for this one (e.g. jaw wide open for surprised vs scared).
  const draft: ExpressionDef = { ...defFrom(target, { features, penalties: [], rawLine: CALIBRATION_POINT }) };
  const rivalScores = APP_IDS.filter((id) => id !== target).map((id) => ({
    id,
    score: mean(train.filter((s) => s.label === id).map((s) => scoreExpression(draft, s.shapes, s.baseline, OPTS).score)),
  }));
  const rival = rivalScores.sort((a, b) => b.score - a.score)[0].id;
  const rivals = train.filter((s) => s.label === rival);
  const penalties = MOVEMENT_NAMES.filter((name) => !features.some((f) => f.name === name))
    .map((name) => {
      const full = fullFor(rivals, name);
      return {
        name,
        full,
        d: separation(
          rivals.map((s) => norm(s, name, full)),
          mine.map((s) => norm(s, name, full)),
        ),
      };
    })
    .filter((p) => p.d >= 1)
    .sort((a, b) => b.d - a.d)
    .slice(0, MAX_PENALTIES)
    .map((p) => ({ name: p.name, full: round(p.full), weight: round(p.d * 0.5, 2) }));

  // Goal line: the raw score that only FALSE_ALARM_TARGET of other faces
  // reach is shown as CALIBRATION_POINT. Bounded so a faint expression is
  // never made trivially easy, nor a strong one impossible.
  const raw = defFrom(target, { features, penalties, rawLine: CALIBRATION_POINT });
  const otherScores = others.map((s) => scoreExpression(raw, s.shapes, s.baseline, OPTS).score);
  const rawLine = round(Math.min(0.9, Math.max(0.2, quantile(otherScores, 1 - FALSE_ALARM_TARGET))), 3);

  return { features, penalties, rawLine };
}

const OPTS = { sensitivity: 1, oneSided: false };

function defFrom(id: ExpressionId, t: Tuned): ExpressionDef {
  const base = EXPRESSIONS.find((e) => e.id === id)!;
  const toFeature = (m: { name: string; full: number; weight: number }): Feature => ({
    name: m.name,
    paired: MOVEMENTS[m.name].paired,
    full: m.full,
    weight: m.weight,
    cue: MOVEMENTS[m.name].cue,
    label: MOVEMENTS[m.name].label,
    relax: MOVEMENTS[m.name].relax,
  });
  return { ...base, features: t.features.map(toFeature), penalties: t.penalties.map(toFeature), rawLine: t.rawLine };
}

function fitAll(train: Sample[]): ExpressionDef[] {
  return APP_IDS.map((id) => defFrom(id, fitExpression(id, train)));
}

// Evaluation -------------------------------------------------------------------

interface Scored {
  label: Label;
  scores: Record<ExpressionId, number>;
}

function scoreAll(defs: ExpressionDef[], test: Sample[]): Scored[] {
  return test.map((s) => ({
    label: s.label,
    scores: Object.fromEntries(defs.map((d) => [d.id, scoreExpression(d, s.shapes, s.baseline, OPTS).score])) as Record<
      ExpressionId,
      number
    >,
  }));
}

function crossValidated(folds = 5): Scored[] {
  const out: Scored[] = [];
  for (let k = 0; k < folds; k++) {
    const testPeople = new Set(people.filter((_, i) => i % folds === k));
    const defs = fitAll(samples.filter((s) => !testPeople.has(s.person)));
    out.push(...scoreAll(defs, samples.filter((s) => testPeople.has(s.person))));
  }
  return out;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

function summarise(name: string, scored: Scored[]) {
  const app = scored.filter((s) => (APP_IDS as Label[]).includes(s.label));
  const top1 = mean(
    app.map((s) => {
      const best = APP_IDS.reduce((a, b) => (s.scores[b] > s.scores[a] ? b : a));
      return best === s.label ? 1 : 0;
    }),
  );
  const rows = APP_IDS.map((id) => {
    const mine = scored.filter((s) => s.label === id).map((s) => s.scores[id]);
    const rest = scored.filter((s) => s.label !== id).map((s) => s.scores[id]);
    return {
      id,
      hit: mean(mine.map((v) => (v >= THRESHOLD ? 1 : 0))),
      falseAlarm: mean(rest.map((v) => (v >= THRESHOLD ? 1 : 0))),
      median: quantile(mine, 0.5),
      low: quantile(mine, 0.25),
    };
  });
  return { name, top1, rows };
}

function matrix(scored: Scored[]) {
  const labels: Label[] = [...APP_IDS, 'disgust', 'neutral'];
  const head = `| Made ↓ / scored as → | ${APP_IDS.join(' | ')} |\n|---|${APP_IDS.map(() => '---:').join('|')}|`;
  const body = labels
    .filter((l) => scored.some((s) => s.label === l))
    .map((l) => {
      const mine = scored.filter((s) => s.label === l);
      return `| ${l} (${mine.length}) | ${APP_IDS.map((id) => {
        const v = Math.round(mean(mine.map((s) => s.scores[id])) * 100);
        return l === id ? `**${v}**` : String(v);
      }).join(' | ')} |`;
    });
  return [head, ...body].join('\n');
}

function table(a: ReturnType<typeof summarise>, b: ReturnType<typeof summarise>) {
  const lines = [
    `| Expression | Reaches ${THRESHOLD} (${a.name}) | Reaches ${THRESHOLD} (${b.name}) | False alarms (${a.name}) | False alarms (${b.name}) | Median score (${b.name}) | Lower quarter (${b.name}) |`,
    '|---|---:|---:|---:|---:|---:|---:|',
  ];
  for (const [i, ra] of a.rows.entries()) {
    const rb = b.rows[i];
    lines.push(
      `| ${ra.id} | ${pct(ra.hit)} | ${pct(rb.hit)} | ${pct(ra.falseAlarm)} | ${pct(rb.falseAlarm)} | ${pct(rb.median)} | ${pct(rb.low)} |`,
    );
  }
  return lines.join('\n');
}

// Run --------------------------------------------------------------------------

const counts = Object.fromEntries(
  [...APP_IDS, 'disgust', 'neutral'].map((l) => [l, samples.filter((s) => s.label === l).length]),
);
console.log(`${samples.length} samples from ${people.length} people:`, counts);

const current = scoreAll(EXPRESSIONS, samples);
const fitted = crossValidated();
const before = summarise('current', current);
const after = summarise('tuned', fitted);
const final = fitAll(samples);

const tunedFile = {
  source: `KDEF (${people.filter((p) => !p.startsWith('own')).length} people)${args.samples.length ? ` + ${args.samples.length} own recording(s)` : ''}`,
  generatedAt: new Date().toISOString(),
  expressions: Object.fromEntries(
    final.map((d) => [
      d.id,
      {
        features: d.features.map(({ name, full, weight }) => ({ name, full, weight })),
        penalties: d.penalties.map(({ name, full, weight }) => ({ name, full, weight })),
        rawLine: d.rawLine,
      },
    ]),
  ),
};

const weightsText = final
  .map(
    (d) =>
      `- **${d.id}** (goal line at raw ${d.rawLine}): ${d.features.map((f) => `${f.label} (×${f.weight}, full at ${f.full})`).join(', ')}` +
      (d.penalties.length ? `. Counts against: ${d.penalties.map((p) => `${p.label} (×${p.weight})`).join(', ')}` : ''),
  )
  .join('\n');

const report = `# Expression tuning report

Generated ${tunedFile.generatedAt} from ${samples.length} photos of ${people.length} people.
Current app scoring: ${SCORING_SOURCE}. Threshold checked: ${THRESHOLD} (Explore mode's goal line).

## Picking the right expression

Top-1 accuracy (highest-scoring expression is the one being made):
- current: **${pct(before.top1)}**
- tuned, on people it never saw: **${pct(after.top1)}**

## Per expression

${table(before, after)}

"Reaches" = share of photos of that expression scoring at or above the goal line.
"False alarms" = share of photos of *other* expressions (and resting faces) that also reach it.

## Average scores, tuned (people it never saw)

${matrix(fitted)}

## Average scores, current

${matrix(current)}

## Tuned weights (fitted on everyone)

${weightsText}
`;

mkdirSync('scripts/tuning/out', { recursive: true });
writeFileSync('scripts/tuning/out/report.md', report);
writeFileSync('scripts/tuning/out/tuned-weights.candidate.json', JSON.stringify(tunedFile, null, 2) + '\n');
console.log('\n' + report);
if (args.apply) {
  writeFileSync('src/face/tuned-weights.json', JSON.stringify(tunedFile, null, 2) + '\n');
  console.log('Applied: src/face/tuned-weights.json updated. The app now uses the tuned weights.');
} else {
  console.log('Report saved to scripts/tuning/out/report.md. Run again with --apply to use these weights in the app.');
}
