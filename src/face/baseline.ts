import type { Blendshapes } from './expressions';

// The neutral baseline is a description of the user's own resting face, so it
// stays in this browser and is never uploaded.

interface StoredBaseline {
  capturedAt: string;
  shapes: Blendshapes;
}

const key = (userId: string) => `faceplay:baseline:${userId}`;

export function loadBaseline(userId: string): StoredBaseline | null {
  try {
    const raw = localStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as StoredBaseline) : null;
  } catch {
    return null;
  }
}

export function saveBaseline(userId: string, shapes: Blendshapes) {
  const value: StoredBaseline = { capturedAt: new Date().toISOString(), shapes };
  localStorage.setItem(key(userId), JSON.stringify(value));
}

export function clearBaseline(userId: string) {
  localStorage.removeItem(key(userId));
}
