import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Bruno } from '../components/Bruno';
import { Icon } from '../components/Icon';
import { StickerFace } from '../components/StickerFace';
import {
  POINTS,
  STICKER_BY_ID,
  STICKER_GROUPS,
  STICKERS,
  TIERS,
  tierFor,
  type StickerDef,
} from '../config/stickers';
import { backend } from '../lib/backend';
import { formatDate } from '../lib/progress';
import { useProfile } from '../lib/session';
import type { Attempt, EarnedSticker } from '../lib/types';

/** Number of spiral rings down the spine. */
const RINGS = 15;

interface Page {
  id: string;
  title: string;
  /** Colour of the index tab, or null for pages without a tab (the cover). */
  tab: string | null;
  body: ReactNode;
}

/** A spiral notepad the learner flips through, one section per page. */
export function StickerBook() {
  const profile = useProfile();
  const [owned, setOwned] = useState<EarnedSticker[] | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [page, setPage] = useState(0);

  useEffect(() => {
    backend.listStickers(profile.id).then(setOwned);
    backend.listAttempts(profile.id).then(setAttempts);
  }, [profile.id]);

  const byId = new Map((owned ?? []).map((s) => [s.stickerId, s]));
  const count = owned?.length ?? 0;

  const pages: Page[] = [
    {
      id: 'cover',
      title: 'Cover',
      tab: null,
      body: (
        <div className="cover-body">
          <div className="cover-label">
            <span className="cover-title">My Sticker Book</span>
            <span className="cover-name">{profile.displayName || 'Face Player'}</span>
          </div>
          <Bruno expression="happiness" size={150} />
          <p className="cover-count">
            {count} of {STICKERS.length} collected
          </p>
        </div>
      ),
    },
    {
      id: 'outlines',
      title: 'How outlines grow',
      tab: '#4f9a97',
      body: (
        <>
          <header className="page-head">
            <h2>How outlines grow</h2>
            <p>The more you practise, the fancier your sticker outlines get.</p>
          </header>
          <ul className="points-list">
            <li>
              <b>+{POINTS.practice}</b> for every practice, even when it doesn't work out
            </li>
            <li>
              <b>+{POINTS.success}</b> more when it works
            </li>
            <li>
              <b>+{POINTS.personalBest}</b> more for beating your own best
            </li>
          </ul>
          <div className="tier-legend">
            {TIERS.map((t) => (
              <figure key={t.level}>
                <StickerFace sticker={STICKER_BY_ID['first-step']} tier={t.level} size={50} />
                <figcaption>{t.name}</figcaption>
              </figure>
            ))}
          </div>
          <p className="page-note">
            Bruno stickers grow when you practise that face. All the others grow with everything you
            practise.
          </p>
        </>
      ),
    },
    ...STICKER_GROUPS.map((g, gi) => ({
      id: g.id,
      title: g.title,
      tab: ['#df5a3b', '#efb93a', '#b0703f'][gi],
      body: (
        <>
          <header className="page-head">
            <h2>{g.title}</h2>
            <p>
              {g.blurb} {g.ids.filter((id) => byId.has(id)).length} of {g.ids.length} collected.
            </p>
          </header>
          <div className="page-stickers">
            {g.ids.map((id) => (
              <StickerCell key={id} sticker={STICKER_BY_ID[id]} earned={byId.get(id)} attempts={attempts} />
            ))}
          </div>
        </>
      ),
    })),
  ];

  const last = pages.length - 1;
  const go = useCallback((p: number) => setPage(Math.max(0, Math.min(last, p))), [last]);

  // Arrow keys turn pages, unless the learner is typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') go(page + 1);
      if (e.key === 'ArrowLeft') go(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page, go]);

  if (!owned) return null;

  return (
    <section className="stack">
      <div className="book-head">
        <h1>Sticker book</h1>
        <p className="muted">Flip through with the arrows, the tabs, or your keyboard's arrow keys.</p>
      </div>

      <div className="notebook">
        <div className="spiral" aria-hidden>
          {Array.from({ length: RINGS }, (_, i) => (
            <span key={i} />
          ))}
        </div>

        <div className="pages">
          {pages.map((p, i) => (
            <article
              key={p.id}
              className={`sheet${p.id === 'cover' ? ' cover' : ''}${i < page ? ' turned' : ''}`}
              style={{ zIndex: i < page ? 200 + i : 100 - i }}
              inert={i !== page}
              aria-hidden={i !== page}
              aria-label={p.title}
            >
              {p.body}
              {i > 0 && (
                <span className="page-number">
                  {i} / {last}
                </span>
              )}
              {i < last && (
                <button className="page-corner" onClick={() => go(i + 1)} aria-label="Turn the page" />
              )}
            </article>
          ))}
        </div>

        <nav className="page-tabs" aria-label="Sticker book sections">
          {pages.map(
            (p, i) =>
              p.tab && (
                <button
                  key={p.id}
                  className={i === page ? 'active' : ''}
                  style={{ background: p.tab }}
                  onClick={() => go(i)}
                  aria-current={i === page ? 'page' : undefined}
                >
                  {p.title === 'How outlines grow' ? 'Outlines' : p.title}
                </button>
              ),
          )}
        </nav>
      </div>

      <div className="book-controls">
        <button onClick={() => go(page - 1)} disabled={page === 0}>
          <Icon name="arrowLeft" size={22} /> Back
        </button>
        <span aria-live="polite">{pages[page].title}</span>
        <button className="primary" onClick={() => go(page + 1)} disabled={page === last}>
          Next <Icon name="arrowRight" size={22} />
        </button>
      </div>
    </section>
  );
}

function StickerCell({
  sticker,
  earned,
  attempts,
}: {
  sticker: StickerDef;
  earned: EarnedSticker | undefined;
  attempts: Attempt[];
}) {
  if (!earned) {
    return (
      <div className="sticker locked">
        <StickerFace sticker={sticker} size={70} />
        <strong>{sticker.name}</strong>
        <small>{sticker.howToEarn}</small>
      </div>
    );
  }
  const tier = tierFor(sticker, attempts);
  return (
    <div className="sticker earned" title={`Earned ${formatDate(earned.earnedAt)}`}>
      <StickerFace sticker={sticker} tier={tier.level} size={70} />
      <strong>{sticker.name}</strong>
      <span className="tier-line">
        <span className="tier-name">{tier.name}</span>
        <small>{tier.next ? `${tier.next.at - tier.points} to ${tier.next.name}` : 'Top outline!'}</small>
      </span>
      {tier.next && (
        <span className="mini-meter" aria-hidden>
          <span style={{ width: `${Math.min(100, (tier.points / tier.next.at) * 100)}%` }} />
        </span>
      )}
    </div>
  );
}
