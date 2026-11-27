import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MODE_BY_ID } from '../config/modes';
import { clearBaseline, loadBaseline } from '../face/baseline';
import { backend } from '../lib/backend';
import { useProfile, useSession } from '../lib/session';
import type { LinkedCaregiver } from '../lib/types';

export function Settings() {
  const profile = useProfile();
  const { refreshProfile } = useSession();
  const [name, setName] = useState(profile.displayName);
  const [saved, setSaved] = useState(false);
  const [caregivers, setCaregivers] = useState<LinkedCaregiver[]>([]);
  const [hasBaseline, setHasBaseline] = useState(!!loadBaseline(profile.id));
  const isLearner = profile.role === 'learner';

  useEffect(() => {
    if (isLearner) backend.listCaregivers().then(setCaregivers);
  }, [isLearner]);

  async function saveName() {
    await backend.updateProfile(profile.id, { displayName: name.trim() });
    await refreshProfile();
    setSaved(true);
  }

  async function unlink(id: string) {
    await backend.unlinkCaregiver(id);
    setCaregivers((c) => c.filter((x) => x.id !== id));
  }

  return (
    <section className="stack">
      <h1>Settings</h1>

      <div className="card stack">
        <h2>Your name</h2>
        <div className="row">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            aria-label="Your name"
          />
          <button onClick={saveName}>{saved ? 'Saved' : 'Save'}</button>
        </div>
      </div>

      {isLearner && (
        <>
          <div className="card stack">
            <h2>Mode and goals</h2>
            <p className="muted">
              {profile.mode ? `${MODE_BY_ID[profile.mode].name} mode` : 'No mode chosen'} ·{' '}
              {profile.goals.length} goal{profile.goals.length === 1 ? '' : 's'}
            </p>
            <Link className="button" to="/goals">
              Change mode or goals
            </Link>
          </div>

          <div className="card stack">
            <h2>Share progress with a caregiver</h2>
            <p className="muted">
              Give this code to a caregiver or therapist if you want them to see your scores and
              stickers. They never see your camera.
            </p>
            <p className="share-code">{profile.shareCode}</p>
            {caregivers.length > 0 ? (
              <ul className="list">
                {caregivers.map((c) => (
                  <li key={c.id}>
                    {c.displayName} can see your progress
                    <button onClick={() => unlink(c.id)}>Stop sharing</button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nobody can see your progress right now.</p>
            )}
          </div>

          <div className="card stack">
            <h2>Privacy</h2>
            <p className="muted">
              Your video is processed on this computer and is never recorded or uploaded. Your
              resting-face measurements are stored only in this browser. Only scores, goals and
              stickers are saved to your account.
            </p>
            {hasBaseline && (
              <button
                onClick={() => {
                  clearBaseline(profile.id);
                  setHasBaseline(false);
                }}
              >
                Delete my resting-face measurements
              </button>
            )}
          </div>
        </>
      )}

      <button onClick={() => backend.signOut()}>Sign out</button>
    </section>
  );
}
