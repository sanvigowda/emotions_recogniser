import { NavLink, Outlet } from 'react-router-dom';
import { backend } from '../lib/backend';
import { useProfile } from '../lib/session';

export function Layout() {
  const profile = useProfile();
  const isLearner = profile.role === 'learner';

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span aria-hidden>🙂</span> Face Play
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            {isLearner ? 'Practise' : 'Learners'}
          </NavLink>
          {isLearner && <NavLink to="/stickers">Sticker book</NavLink>}
          <NavLink to="/settings">Settings</NavLink>
        </nav>
      </header>
      {backend.kind === 'local' && (
        <p className="demo-banner">
          Demo mode: accounts and progress are saved in this browser only.
        </p>
      )}
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
