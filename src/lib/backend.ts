import type { Attempt, EarnedSticker, LearnerSummary, LinkedCaregiver, Profile, Role } from './types';
import { createLocalBackend } from './localBackend';
import { createSupabaseBackend } from './supabaseBackend';

export type ProfilePatch = Partial<Pick<Profile, 'displayName' | 'mode' | 'goals'>>;
export type NewAttempt = Omit<Attempt, 'id' | 'createdAt'>;

/**
 * Everything the app stores. Raw face data never goes through here: only
 * scores, choices and stickers. Baselines stay in the browser (see baseline.ts).
 */
export interface Backend {
  kind: 'local' | 'supabase';

  currentUserId(): Promise<string | null>;
  onAuthChange(cb: (userId: string | null) => void): () => void;
  signUp(email: string, password: string, displayName: string, role: Role): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;

  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(userId: string, patch: ProfilePatch): Promise<void>;

  listAttempts(userId: string): Promise<Attempt[]>;
  addAttempt(attempt: NewAttempt): Promise<Attempt>;

  listStickers(userId: string): Promise<EarnedSticker[]>;
  awardStickers(userId: string, stickerIds: string[]): Promise<void>;

  /** Caregiver: follow a learner using the code the learner shared. */
  linkWithCode(code: string): Promise<void>;
  /** Caregiver: every learner who has shared progress with me. */
  listLearners(): Promise<LearnerSummary[]>;
  /** Learner: who can currently see my progress. */
  listCaregivers(): Promise<LinkedCaregiver[]>;
  /** Learner: stop sharing with a caregiver. */
  unlinkCaregiver(caregiverId: string): Promise<void>;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const backend: Backend =
  url && anonKey ? createSupabaseBackend(url, anonKey) : createLocalBackend();
