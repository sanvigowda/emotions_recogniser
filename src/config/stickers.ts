import { EXPRESSIONS, type ExpressionId } from '../face/expressions';
import type { Attempt } from '../lib/types';

export interface StickerDef {
  id: string;
  emoji: string;
  name: string;
  howToEarn: string;
  /** Returns true when the attempt history earns this sticker. */
  earned: (attempts: Attempt[]) => boolean;
}

const succeeded = (attempts: Attempt[], e: ExpressionId) =>
  attempts.some((a) => a.expression === e && a.success);

const distinctDays = (attempts: Attempt[]) =>
  new Set(attempts.map((a) => a.createdAt.slice(0, 10))).size;

/** Best score minus first score for one expression, in points (0..100). */
const improvement = (attempts: Attempt[], e: ExpressionId) => {
  const mine = attempts
    .filter((a) => a.expression === e)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (mine.length < 2) return 0;
  const best = Math.max(...mine.map((a) => a.peakScore));
  return Math.round((best - mine[0].peakScore) * 100);
};

export const STICKERS: StickerDef[] = [
  {
    id: 'first-step',
    emoji: '👣',
    name: 'First Step',
    howToEarn: 'Finish your first practice',
    earned: (a) => a.length >= 1,
  },
  {
    id: 'sunshine',
    emoji: '🌞',
    name: 'Sunshine',
    howToEarn: 'Show a happy face',
    earned: (a) => succeeded(a, 'happiness'),
  },
  {
    id: 'firework',
    emoji: '🎆',
    name: 'Firework',
    howToEarn: 'Show a surprised face',
    earned: (a) => succeeded(a, 'surprise'),
  },
  {
    id: 'raincloud',
    emoji: '🌧️',
    name: 'Raincloud',
    howToEarn: 'Show a sad face',
    earned: (a) => succeeded(a, 'sadness'),
  },
  {
    id: 'thundercloud',
    emoji: '⛈️',
    name: 'Thundercloud',
    howToEarn: 'Show an angry face',
    earned: (a) => succeeded(a, 'anger'),
  },
  {
    id: 'ghost',
    emoji: '👻',
    name: 'Brave Ghost',
    howToEarn: 'Show a scared face',
    earned: (a) => succeeded(a, 'fear'),
  },
  {
    id: 'tricky-trio',
    emoji: '🏅',
    name: 'Tricky Trio',
    howToEarn: 'Show sad, angry and scared faces',
    earned: (a) => succeeded(a, 'sadness') && succeeded(a, 'anger') && succeeded(a, 'fear'),
  },
  {
    id: 'growing',
    emoji: '🌻',
    name: 'Growing',
    howToEarn: 'Beat your first score on any expression by 20 points',
    earned: (a) => EXPRESSIONS.some((e) => improvement(a, e.id) >= 20),
  },
  {
    id: 'ten-faces',
    emoji: '🔟',
    name: 'Ten Faces',
    howToEarn: 'Complete 10 successful practices',
    earned: (a) => a.filter((x) => x.success).length >= 10,
  },
  {
    id: 'three-days',
    emoji: '📅',
    name: 'Coming Back',
    howToEarn: 'Practise on 3 different days',
    earned: (a) => distinctDays(a) >= 3,
  },
];

export const STICKER_BY_ID = Object.fromEntries(STICKERS.map((s) => [s.id, s]));

/** Stickers the history now qualifies for that the user does not own yet. */
export function newlyEarned(attempts: Attempt[], owned: Set<string>): StickerDef[] {
  return STICKERS.filter((s) => !owned.has(s.id) && s.earned(attempts));
}
