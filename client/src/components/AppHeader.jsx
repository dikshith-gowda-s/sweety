import { useAuth } from '../auth/AuthContext.jsx';
import { Logo } from './Logo.jsx';

export function AppHeader() {
  const { user, logout } = useAuth();
  return (
    <header className="topbar">
      <div className="topbar__inner container">
        <Logo />
        <div className="topbar__right">
          <span className="topbar__hello">Hi, {user.name.split(' ')[0]}</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>Log out</button>
        </div>
      </div>
    </header>
  );
}
