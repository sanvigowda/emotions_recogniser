import { useEffect, useState } from 'react';
import { STICKERS } from '../config/stickers';
import { backend } from '../lib/backend';
import { formatDate } from '../lib/progress';
import { useProfile } from '../lib/session';
import type { EarnedSticker } from '../lib/types';

export function StickerBook() {
  const profile = useProfile();
  const [owned, setOwned] = useState<EarnedSticker[] | null>(null);

  useEffect(() => {
    backend.listStickers(profile.id).then(setOwned);
  }, [profile.id]);

  if (!owned) return null;
  const byId = new Map(owned.map((s) => [s.stickerId, s]));

  return (
    <section className="stack">
      <h1>Sticker book</h1>
      <p className="muted">
        {owned.length} of {STICKERS.length} collected.
      </p>
      <div className="sticker-grid">
        {STICKERS.map((s) => {
          const earned = byId.get(s.id);
          return (
            <div key={s.id} className={`sticker ${earned ? 'earned' : 'locked'}`}>
              <span aria-hidden>{s.emoji}</span>
              <strong>{s.name}</strong>
              <small>{earned ? `Earned ${formatDate(earned.earnedAt)}` : s.howToEarn}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}
