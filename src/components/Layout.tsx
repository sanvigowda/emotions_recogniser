import { NavLink, Outlet } from 'react-router-dom';
import { backend } from '../lib/backend';
import { Bruno } from './Bruno';
import { Icon } from './Icon';
import { useProfile } from '../lib/session';

export function Layout() {
  const profile = useProfile();
  const isLearner = profile.role === 'learner';

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <Bruno expression="happiness" size={44} decorative /> Face Play
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            <Icon name={isLearner ? 'mirror' : 'people'} size={22} />
            {isLearner ? 'Practise' : 'Learners'}
          </NavLink>
          {isLearner && (
            <NavLink to="/stickers">
              <Icon name="book" size={22} />
              Sticker book
            </NavLink>
          )}
          <NavLink to="/settings">
            <Icon name="gear" size={22} />
            Settings
          </NavLink>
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
