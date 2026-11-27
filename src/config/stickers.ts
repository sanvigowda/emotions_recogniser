import type { IconName } from '../components/Icon';
import { EXPRESSIONS, type ExpressionId } from '../face/expressions';
import type { Attempt } from '../lib/types';

export interface StickerDef {
  id: string;
  /** Expression stickers show Bruno's face; the rest show an icon. */
  bruno?: ExpressionId;
  icon?: IconName;
  name: string;
  howToEarn: string;
  /** Returns true when the attempt history earns this sticker. */
  earned: (attempts: Attempt[]) => boolean;
}

// Helpers -------------------------------------------------------------------

const byDate = (attempts: Attempt[]) => [...attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

const succeeded = (attempts: Attempt[], e: ExpressionId) =>
  attempts.some((a) => a.expression === e && a.success);

const tried = (attempts: Attempt[], e: ExpressionId) => attempts.some((a) => a.expression === e);

const day = (a: Attempt) => a.createdAt.slice(0, 10);

const distinctDays = (attempts: Attempt[]) => new Set(attempts.map(day)).size;

const mostInOneDay = (attempts: Attempt[]) => {
  const counts = new Map<string, number>();
  for (const a of attempts) counts.set(day(a), (counts.get(day(a)) ?? 0) + 1);
  return Math.max(0, ...counts.values());
};

/** True if the learner came back after at least `gapDays` days away. */
const cameBackAfter = (attempts: Attempt[], gapDays: number) => {
  const days = [...new Set(attempts.map(day))].sort();
  return days.some((d, i) => i > 0 && (Date.parse(d) - Date.parse(days[i - 1])) / 86_400_000 >= gapDays);
};

/** Best score minus first score for one expression, in points (0..100). */
const improvement = (attempts: Attempt[], e: ExpressionId) => {
  const mine = byDate(attempts.filter((a) => a.expression === e));
  if (mine.length < 2) return 0;
  const best = Math.max(...mine.map((a) => a.peakScore));
  return Math.round((best - mine[0].peakScore) * 100);
};

const bestImprovement = (attempts: Attempt[]) =>
  Math.max(0, ...EXPRESSIONS.map((e) => improvement(attempts, e.id)));

// Stickers ------------------------------------------------------------------
// Ids are stored in the database, so never change an existing id.

export const STICKERS: StickerDef[] = [
  // One for each expression, showing Bruno's face.
  {
    id: 'sunshine',
    bruno: 'happiness',
    name: 'Happy Bruno',
    howToEarn: 'Show a happy face',
    earned: (a) => succeeded(a, 'happiness'),
  },
  {
    id: 'firework',
    bruno: 'surprise',
    name: 'Surprised Bruno',
    howToEarn: 'Show a surprised face',
    earned: (a) => succeeded(a, 'surprise'),
  },
  {
    id: 'raincloud',
    bruno: 'sadness',
    name: 'Sad Bruno',
    howToEarn: 'Show a sad face',
    earned: (a) => succeeded(a, 'sadness'),
  },
  {
    id: 'thundercloud',
    bruno: 'anger',
    name: 'Angry Bruno',
    howToEarn: 'Show an angry face',
    earned: (a) => succeeded(a, 'anger'),
  },
  {
    id: 'ghost',
    bruno: 'fear',
    name: 'Scared Bruno',
    howToEarn: 'Show a scared face',
    earned: (a) => succeeded(a, 'fear'),
  },

  // Effort: showing up and trying.
  {
    id: 'first-step',
    icon: 'paws',
    name: 'First Step',
    howToEarn: 'Finish your first practice',
    earned: (a) => a.length >= 1,
  },
  {
    id: 'brave-try',
    icon: 'heart',
    name: 'Brave Try',
    howToEarn: 'Have a go at sad, angry and scared, even if they don’t work yet',
    earned: (a) => tried(a, 'sadness') && tried(a, 'anger') && tried(a, 'fear'),
  },
  {
    id: 'keep-going',
    icon: 'flame',
    name: 'Keep Going',
    howToEarn: 'Practise 5 times in one day',
    earned: (a) => mostInOneDay(a) >= 5,
  },
  {
    id: 'three-days',
    icon: 'calendar',
    name: 'Coming Back',
    howToEarn: 'Practise on 3 different days',
    earned: (a) => distinctDays(a) >= 3,
  },
  {
    id: 'mountain-top',
    icon: 'mountain',
    name: 'Mountain Top',
    howToEarn: 'Practise on 7 different days',
    earned: (a) => distinctDays(a) >= 7,
  },
  {
    id: 'welcome-back',
    icon: 'moon',
    name: 'Welcome Back',
    howToEarn: 'Come back to practise after a week or more away',
    earned: (a) => cameBackAfter(a, 7),
  },
  {
    id: 'fifty-faces',
    icon: 'trophy',
    name: 'Fifty Faces',
    howToEarn: 'Finish 50 practices',
    earned: (a) => a.length >= 50,
  },

  // Getting better.
  {
    id: 'warm-up',
    icon: 'sun',
    name: 'Warmed Up',
    howToEarn: 'Show both warm-ups: happy and surprised',
    earned: (a) => succeeded(a, 'happiness') && succeeded(a, 'surprise'),
  },
  {
    id: 'tricky-trio',
    icon: 'medal',
    name: 'Tricky Trio',
    howToEarn: 'Show sad, angry and scared faces',
    earned: (a) => succeeded(a, 'sadness') && succeeded(a, 'anger') && succeeded(a, 'fear'),
  },
  {
    id: 'full-rainbow',
    icon: 'rainbow',
    name: 'Full Rainbow',
    howToEarn: 'Show all five expressions',
    earned: (a) => EXPRESSIONS.every((e) => succeeded(a, e.id)),
  },
  {
    id: 'growing',
    icon: 'sunflower',
    name: 'Growing',
    howToEarn: 'Beat your first score on any expression by 20 points',
    earned: (a) => bestImprovement(a) >= 20,
  },
  {
    id: 'big-leap',
    icon: 'rocket',
    name: 'Big Leap',
    howToEarn: 'Beat your first score on any expression by 40 points',
    earned: (a) => bestImprovement(a) >= 40,
  },
  {
    id: 'ten-faces',
    icon: 'ten',
    name: 'Ten Faces',
    howToEarn: 'Complete 10 successful practices',
    earned: (a) => a.filter((x) => x.success).length >= 10,
  },
  {
    id: 'shining-face',
    icon: 'star',
    name: 'Shining Face',
    howToEarn: 'Reach 90% on any expression',
    earned: (a) => a.some((x) => x.peakScore >= 0.9),
  },
];

export const STICKER_BY_ID = Object.fromEntries(STICKERS.map((s) => [s.id, s]));

/** Sections of the sticker book, one page each. */
export const STICKER_GROUPS = [
  {
    id: 'bruno',
    title: 'Bruno Faces',
    blurb: 'One for each face you practise.',
    ids: ['sunshine', 'firework', 'raincloud', 'thundercloud', 'ghost'],
  },
  {
    id: 'effort',
    title: 'Effort',
    blurb: 'For showing up and having a go.',
    ids: ['first-step', 'brave-try', 'keep-going', 'three-days', 'mountain-top', 'welcome-back', 'fifty-faces'],
  },
  {
    id: 'better',
    title: 'Getting Better',
    blurb: 'For beating your own best.',
    ids: ['warm-up', 'tricky-trio', 'full-rainbow', 'growing', 'big-leap', 'ten-faces', 'shining-face'],
  },
] as const;

/** Stickers the history now qualifies for that the user does not own yet. */
export function newlyEarned(attempts: Attempt[], owned: Set<string>): StickerDef[] {
  return STICKERS.filter((s) => !owned.has(s.id) && s.earned(attempts));
}

// Outlines ------------------------------------------------------------------
// A sticker's outline upgrades as the learner keeps putting in effort.
// Effort points: 1 for every practice (trying counts), 2 more when it
// succeeds, and 3 more for beating your own best on that expression.
// Expression stickers grow with practice of that expression; the others grow
// with practice across everything.

export const TIERS = [
  { level: 1, name: 'Paper' },
  { level: 2, name: 'Copper' },
  { level: 3, name: 'Teal' },
  { level: 4, name: 'Gold' },
  { level: 5, name: 'Shining' },
] as const;

export type TierLevel = (typeof TIERS)[number]['level'];

const EXPRESSION_THRESHOLDS = [0, 8, 20, 40, 70];
const OVERALL_THRESHOLDS = [0, 25, 60, 120, 200];

export const POINTS = { practice: 1, success: 2, personalBest: 3 };

/** Effort points per expression from the whole history. */
export function effortByExpression(attempts: Attempt[]): Record<ExpressionId, number> {
  const points = Object.fromEntries(EXPRESSIONS.map((e) => [e.id, 0])) as Record<ExpressionId, number>;
  const best: Partial<Record<ExpressionId, number>> = {};
  for (const a of byDate(attempts)) {
    let p = POINTS.practice;
    if (a.success) p += POINTS.success;
    const prev = best[a.expression];
    if (prev !== undefined && a.peakScore > prev) p += POINTS.personalBest;
    best[a.expression] = Math.max(prev ?? 0, a.peakScore);
    points[a.expression] += p;
  }
  return points;
}

export interface StickerTier {
  level: TierLevel;
  name: string;
  points: number;
  /** The next outline and how many points it needs, or null at the top. */
  next: { name: string; at: number } | null;
}

export function tierFor(sticker: StickerDef, attempts: Attempt[]): StickerTier {
  const effort = effortByExpression(attempts);
  const points = sticker.bruno
    ? effort[sticker.bruno]
    : Object.values(effort).reduce((sum, p) => sum + p, 0);
  const thresholds = sticker.bruno ? EXPRESSION_THRESHOLDS : OVERALL_THRESHOLDS;
  let i = 0;
  while (i + 1 < thresholds.length && points >= thresholds[i + 1]) i++;
  const next = i + 1 < TIERS.length ? { name: TIERS[i + 1].name, at: thresholds[i + 1] } : null;
  return { level: TIERS[i].level, name: TIERS[i].name, points, next };
}

/** Owned stickers whose outline went up between two histories. */
export function outlineUpgrades(
  before: Attempt[],
  after: Attempt[],
  owned: Set<string>,
): { sticker: StickerDef; tier: StickerTier }[] {
  return STICKERS.filter((s) => owned.has(s.id))
    .map((s) => ({ sticker: s, was: tierFor(s, before).level, tier: tierFor(s, after) }))
    .filter((x) => x.tier.level > x.was)
    .map(({ sticker, tier }) => ({ sticker, tier }));
}
