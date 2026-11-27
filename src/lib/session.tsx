import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backend } from './backend';
import type { Profile } from './types';

interface SessionValue {
  loading: boolean;
  userId: string | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const loadProfile = useCallback(async (id: string | null) => {
    setUserId(id);
    setProfile(id ? await backend.getProfile(id) : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    backend.currentUserId().then(loadProfile);
    return backend.onAuthChange((id) => {
      setLoading(true);
      loadProfile(id);
    });
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (userId) setProfile(await backend.getProfile(userId));
  }, [userId]);

  return (
    <SessionContext.Provider value={{ loading, userId, profile, refreshProfile }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

/** For pages that only render once signed in with a profile. */
export function useProfile(): Profile {
  const { profile } = useSession();
  if (!profile) throw new Error('useProfile called without a signed-in profile');
  return profile;
}
