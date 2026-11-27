import { useState, type FormEvent } from 'react';
import { Bruno } from '../components/Bruno';
import { backend } from '../lib/backend';
import type { Role } from '../lib/types';

export function Login() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<Role>('learner');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') await backend.signUp(email, password, displayName.trim(), role);
      else await backend.signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <div className="auth-inner">
        <Bruno expression={mode === 'signup' ? 'surprise' : 'happiness'} size={130} />
        <h1 className="auth-title">Face Play</h1>
        <p className="bubble">
          Hi, I'm Bruno! Let's practise faces together, at your own pace, and fill up your sticker
          book.
        </p>
      <div className="card auth-card">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'signin'} onClick={() => setMode('signin')}>
            Sign in
          </button>
          <button role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')}>
            Create account
          </button>
        </div>

        <form onSubmit={submit} className="stack">
          {mode === 'signup' && (
            <>
              <label>
                Your name
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </label>
              <fieldset className="role-pick">
                <legend>I am…</legend>
                <label className={role === 'learner' ? 'chip selected' : 'chip'}>
                  <input
                    type="radio"
                    name="role"
                    checked={role === 'learner'}
                    onChange={() => setRole('learner')}
                  />
                  Practising for myself
                </label>
                <label className={role === 'caregiver' ? 'chip selected' : 'chip'}>
                  <input
                    type="radio"
                    name="role"
                    checked={role === 'caregiver'}
                    onChange={() => setRole('caregiver')}
                  />
                  A caregiver or therapist
                </label>
              </fieldset>
            </>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </div>
      </div>
    </main>
  );
}
