import type { ExpressionId } from '../face/expressions';
import type { ModeId } from '../config/modes';

export type Role = 'learner' | 'caregiver';

export interface Profile {
  id: string;
  displayName: string;
  role: Role;
  /** Null until the learner has picked a mode. */
  mode: ModeId | null;
  goals: ExpressionId[];
  /** Learners share this with a caregiver to let them follow progress. */
  shareCode: string | null;
}

export interface Attempt {
  id: string;
  userId: string;
  expression: ExpressionId;
  mode: ModeId;
  /** Highest smoothed score reached, 0..1, relative to the user's baseline. */
  peakScore: number;
  success: boolean;
  createdAt: string;
}

export interface EarnedSticker {
  stickerId: string;
  earnedAt: string;
}

export interface LearnerSummary {
  profile: Profile;
  attempts: Attempt[];
  stickers: EarnedSticker[];
}

export interface LinkedCaregiver {
  id: string;
  displayName: string;
}
