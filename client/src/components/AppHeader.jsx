import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { shortName } from '../lib/names.js';
import { Logo } from './Logo.jsx';

const KEY = 'sweety_large_text';

/** "A+" makes all text bigger (everything is sized in rem), remembered on this device. */
function useLargeText() {
  const [on, setOn] = useState(() => {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('text-lg', on);
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage unavailable */ }
  }, [on]);
  return [on, setOn];
}

export function AppHeader() {
  const { user, logout } = useAuth();
  const [large, setLarge] = useLargeText();
  return (
    <header className="topbar">
      <div className="topbar__inner container">
        <Logo />
        <div className="topbar__right">
          <span className="topbar__hello">Hi, {shortName(user.name)}</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-pressed={large}
            aria-label="Larger text"
            title="Larger text"
            onClick={() => setLarge((v) => !v)}
          >
            A+
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>Log out</button>
        </div>
      </div>
    </header>
  );
}
