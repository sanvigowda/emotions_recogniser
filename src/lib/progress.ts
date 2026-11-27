import type { ExpressionId } from '../face/expressions';
import type { Attempt } from './types';

export interface ExpressionProgress {
  attempts: number;
  successes: number;
  /** Peak score of the first attempt, as a 0..100 percentage. */
  first: number | null;
  best: number | null;
  lastPractised: string | null;
}

const pct = (x: number) => Math.round(x * 100);

/** Progress for one expression, always relative to the user's own history. */
export function progressFor(attempts: Attempt[], expression: ExpressionId): ExpressionProgress {
  const mine = attempts
    .filter((a) => a.expression === expression)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (!mine.length) return { attempts: 0, successes: 0, first: null, best: null, lastPractised: null };
  return {
    attempts: mine.length,
    successes: mine.filter((a) => a.success).length,
    first: pct(mine[0].peakScore),
    best: pct(Math.max(...mine.map((a) => a.peakScore))),
    lastPractised: mine[mine.length - 1].createdAt,
  };
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
