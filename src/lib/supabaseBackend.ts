import { createClient } from '@supabase/supabase-js';
import type { Backend, NewAttempt, ProfilePatch } from './backend';
import type { Attempt, EarnedSticker, Profile } from './types';

// Row shapes as stored in Postgres (see supabase/migrations).
interface ProfileRow {
  id: string;
  display_name: string;
  role: Profile['role'];
  mode: Profile['mode'];
  goals: Profile['goals'];
  share_code: string | null;
}
interface AttemptRow {
  id: string;
  user_id: string;
  expression: Attempt['expression'];
  mode: Attempt['mode'];
  peak_score: number;
  success: boolean;
  created_at: string;
}
interface StickerRow {
  user_id: string;
  sticker_id: string;
  earned_at: string;
}

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  displayName: r.display_name,
  role: r.role,
  mode: r.mode,
  goals: r.goals ?? [],
  shareCode: r.share_code,
});
const toAttempt = (r: AttemptRow): Attempt => ({
  id: r.id,
  userId: r.user_id,
  expression: r.expression,
  mode: r.mode,
  peakScore: r.peak_score,
  success: r.success,
  createdAt: r.created_at,
});
const toSticker = (r: StickerRow): EarnedSticker => ({ stickerId: r.sticker_id, earnedAt: r.earned_at });

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

function throwIfError(res: { error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message);
}

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const sb = createClient(url, anonKey);

  const requireUser = async () => {
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error('Not signed in');
    return data.user.id;
  };

  return {
    kind: 'supabase',

    async currentUserId() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.id ?? null;
    },

    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_event, session) => cb(session?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },

    async signUp(email, password, displayName, role) {
      // The handle_new_user trigger creates the profile from this metadata.
      const res = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName, role } },
      });
      throwIfError(res);
      if (!res.data.session) {
        throw new Error('Check your email to confirm your account, then sign in.');
      }
    },

    async signIn(email, password) {
      throwIfError(await sb.auth.signInWithPassword({ email, password }));
    },

    async signOut() {
      throwIfError(await sb.auth.signOut());
    },

    async getProfile(userId) {
      const row = check(await sb.from('profiles').select('*').eq('id', userId).maybeSingle());
      return row ? toProfile(row as ProfileRow) : null;
    },

    async updateProfile(userId, patch: ProfilePatch) {
      const row: Partial<ProfileRow> = {};
      if (patch.displayName !== undefined) row.display_name = patch.displayName;
      if (patch.mode !== undefined) row.mode = patch.mode;
      if (patch.goals !== undefined) row.goals = patch.goals;
      check(await sb.from('profiles').update(row).eq('id', userId));
    },

    async listAttempts(userId) {
      const rows = check(
        await sb.from('practice_attempts').select('*').eq('user_id', userId).order('created_at'),
      );
      return (rows as AttemptRow[]).map(toAttempt);
    },

    async addAttempt(a: NewAttempt) {
      const row = check(
        await sb
          .from('practice_attempts')
          .insert({
            user_id: a.userId,
            expression: a.expression,
            mode: a.mode,
            peak_score: a.peakScore,
            success: a.success,
          })
          .select()
          .single(),
      );
      return toAttempt(row as AttemptRow);
    },

    async listStickers(userId) {
      const rows = check(await sb.from('stickers').select('*').eq('user_id', userId));
      return (rows as StickerRow[]).map(toSticker);
    },

    async awardStickers(userId, stickerIds) {
      if (!stickerIds.length) return;
      check(
        await sb
          .from('stickers')
          .upsert(
            stickerIds.map((sticker_id) => ({ user_id: userId, sticker_id })),
            { onConflict: 'user_id,sticker_id', ignoreDuplicates: true },
          ),
      );
    },

    async linkWithCode(code) {
      check(await sb.rpc('link_with_share_code', { code: code.trim().toUpperCase() }));
    },

    async listLearners() {
      const me = await requireUser();
      const links = check(
        await sb.from('caregiver_links').select('learner_id').eq('caregiver_id', me),
      ) as { learner_id: string }[];
      const ids = links.map((l) => l.learner_id);
      if (!ids.length) return [];

      const [profiles, attempts, stickers] = await Promise.all([
        sb.from('profiles').select('*').in('id', ids),
        sb.from('practice_attempts').select('*').in('user_id', ids).order('created_at'),
        sb.from('stickers').select('*').in('user_id', ids),
      ]);
      const ps = (check(profiles) as ProfileRow[]).map(toProfile);
      const as = (check(attempts) as AttemptRow[]).map(toAttempt);
      const ss = check(stickers) as StickerRow[];
      return ps.map((profile) => ({
        profile,
        attempts: as.filter((a) => a.userId === profile.id),
        stickers: ss.filter((s) => s.user_id === profile.id).map(toSticker),
      }));
    },

    async listCaregivers() {
      const me = await requireUser();
      const rows = check(
        await sb
          .from('caregiver_links')
          .select('caregiver_id, caregiver:profiles!caregiver_links_caregiver_id_fkey(display_name)')
          .eq('learner_id', me),
      ) as unknown as { caregiver_id: string; caregiver: { display_name: string } | null }[];
      return rows.map((r) => ({ id: r.caregiver_id, displayName: r.caregiver?.display_name ?? 'Caregiver' }));
    },

    async unlinkCaregiver(caregiverId) {
      const me = await requireUser();
      check(
        await sb.from('caregiver_links').delete().eq('learner_id', me).eq('caregiver_id', caregiverId),
      );
    },
  };
}
