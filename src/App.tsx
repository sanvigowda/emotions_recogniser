import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useSession } from './lib/session';
import { Calibrate } from './pages/Calibrate';
import { CaregiverHome } from './pages/CaregiverHome';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Onboarding } from './pages/Onboarding';
import { Practice } from './pages/Practice';
import { Settings } from './pages/Settings';
import { StickerBook } from './pages/StickerBook';

/** Remount Practice when the expression changes so each one starts fresh. */
function PracticeRoute() {
  const { expression } = useParams();
  return <Practice key={expression} />;
}

export function App() {
  const { loading, userId, profile } = useSession();

  if (loading) return <p className="loading">Loading…</p>;
  if (!userId) return <Login />;
  if (!profile) return <p className="loading">We could not load your profile. Try refreshing.</p>;

  if (profile.role === 'caregiver') {
    return (
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<CaregiverHome />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    );
  }

  // Learners pick a mode and goals before anything else.
  const ready = profile.mode && profile.goals.length > 0;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="goals" element={<Onboarding />} />
        {ready ? (
          <>
            <Route index element={<Home />} />
            <Route path="calibrate" element={<Calibrate />} />
            <Route path="practice/:expression" element={<PracticeRoute />} />
            <Route path="stickers" element={<StickerBook />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <Route path="*" element={<Navigate to="/goals" replace />} />
        )}
      </Route>
    </Routes>
  );
}
