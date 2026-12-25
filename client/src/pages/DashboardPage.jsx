import { useAuth } from '../auth/AuthContext.jsx';
import { AppHeader } from '../components/AppHeader.jsx';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AppHeader />
      <main id="main" className="container page">
        <section className="hero-card">
          <p className="eyebrow">{today}</p>
          <h1>{greeting()}, {user.name.split(' ')[0]} 👋</h1>
          <p>Your readings and reports will appear here in the next step.</p>
        </section>
      </main>
    </>
  );
}
