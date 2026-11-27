// Demo backend for running without Supabase. All data lives in this browser's
// localStorage, so it is for local development and demos only.
import type { Backend, NewAttempt, ProfilePatch } from './backend';
import type { Attempt, EarnedSticker, Profile, Role } from './types';

interface Db {
  accounts: Record<string, { userId: string; passwordHash: string }>; // keyed by email
  profiles: Record<string, Profile>;
  attempts: Attempt[];
  stickers: Record<string, EarnedSticker[]>;
  links: { caregiverId: string; learnerId: string }[];
  sessionUserId: string | null;
}

const KEY = 'faceplay:local-db';

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    /* fall through to an empty db */
  }
  return { accounts: {}, profiles: {}, attempts: [], stickers: {}, links: [], sessionUserId: null };
}

function save(db: Db) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function makeShareCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => alphabet[b % alphabet.length]).join('');
}

export function createLocalBackend(): Backend {
  const listeners = new Set<(id: string | null) => void>();
  const emit = (id: string | null) => listeners.forEach((cb) => cb(id));
  const requireUser = (db: Db) => {
    if (!db.sessionUserId) throw new Error('Not signed in');
    return db.sessionUserId;
  };

  return {
    kind: 'local',

    async currentUserId() {
      return load().sessionUserId;
    },

    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },

    async signUp(email, password, displayName, role: Role) {
      const db = load();
      const key = email.trim().toLowerCase();
      if (db.accounts[key]) throw new Error('An account with that email already exists');
      const userId = crypto.randomUUID();
      db.accounts[key] = { userId, passwordHash: await hash(password) };
      db.profiles[userId] = {
        id: userId,
        displayName,
        role,
        mode: null,
        goals: [],
        shareCode: role === 'learner' ? makeShareCode() : null,
      };
      db.sessionUserId = userId;
      save(db);
      emit(userId);
    },

    async signIn(email, password) {
      const db = load();
      const account = db.accounts[email.trim().toLowerCase()];
      if (!account || account.passwordHash !== (await hash(password))) {
        throw new Error('Email or password is incorrect');
      }
      db.sessionUserId = account.userId;
      save(db);
      emit(account.userId);
    },

    async signOut() {
      const db = load();
      db.sessionUserId = null;
      save(db);
      emit(null);
    },

    async getProfile(userId) {
      return load().profiles[userId] ?? null;
    },

    async updateProfile(userId, patch: ProfilePatch) {
      const db = load();
      db.profiles[userId] = { ...db.profiles[userId], ...patch };
      save(db);
    },

    async listAttempts(userId) {
      return load().attempts.filter((a) => a.userId === userId);
    },

    async addAttempt(attempt: NewAttempt) {
      const db = load();
      const row: Attempt = { ...attempt, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      db.attempts.push(row);
      save(db);
      return row;
    },

    async listStickers(userId) {
      return load().stickers[userId] ?? [];
    },

    async awardStickers(userId, stickerIds) {
      const db = load();
      const owned = db.stickers[userId] ?? [];
      const now = new Date().toISOString();
      for (const id of stickerIds) {
        if (!owned.some((s) => s.stickerId === id)) owned.push({ stickerId: id, earnedAt: now });
      }
      db.stickers[userId] = owned;
      save(db);
    },

    async linkWithCode(code) {
      const db = load();
      const me = requireUser(db);
      const learner = Object.values(db.profiles).find(
        (p) => p.role === 'learner' && p.shareCode === code.trim().toUpperCase(),
      );
      if (!learner) throw new Error('No learner found with that code');
      if (!db.links.some((l) => l.caregiverId === me && l.learnerId === learner.id)) {
        db.links.push({ caregiverId: me, learnerId: learner.id });
        save(db);
      }
    },

    async listLearners() {
      const db = load();
      const me = requireUser(db);
      return db.links
        .filter((l) => l.caregiverId === me)
        .map((l) => db.profiles[l.learnerId])
        .filter(Boolean)
        .map((profile) => ({
          profile,
          attempts: db.attempts.filter((a) => a.userId === profile.id),
          stickers: db.stickers[profile.id] ?? [],
        }));
    },

    async listCaregivers() {
      const db = load();
      const me = requireUser(db);
      return db.links
        .filter((l) => l.learnerId === me)
        .map((l) => db.profiles[l.caregiverId])
        .filter(Boolean)
        .map((p) => ({ id: p.id, displayName: p.displayName }));
    },

    async unlinkCaregiver(caregiverId) {
      const db = load();
      const me = requireUser(db);
      db.links = db.links.filter((l) => !(l.learnerId === me && l.caregiverId === caregiverId));
      save(db);
    },
  };
}
