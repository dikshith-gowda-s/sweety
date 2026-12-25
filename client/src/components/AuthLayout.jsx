import { Logo } from './Logo.jsx';

const BARS = [40, 65, 50, 82, 58, 72, 62];

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth__brand">
        <div className="blob blob--1" aria-hidden="true" />
        <div className="blob blob--2" aria-hidden="true" />
        <Logo light />
        <div className="auth__pitch">
          <h2 className="auth__headline">Know your numbers.<br />Live a little sweeter.</h2>
          <p className="auth__lead">
            Log your blood sugar in seconds and see clear daily and monthly summaries,
            simple enough for everyone in the family.
          </p>
          <ul className="auth__features">
            <li><span aria-hidden="true">✓</span> Four quick slots a day, from fasting to after dinner</li>
            <li><span aria-hidden="true">✓</span> Highest, lowest and average at a glance</li>
            <li><span aria-hidden="true">✓</span> Private by design: only you see your readings</li>
          </ul>
        </div>
        <div className="preview-card" aria-hidden="true">
          <div className="preview-card__top">
            <span>After lunch</span>
            <span className="badge badge--ok">✓ In range</span>
          </div>
          <div className="preview-card__value">142 <small>mg/dl</small></div>
          <div className="preview-card__bars">
            {BARS.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
          </div>
        </div>
      </aside>
      <main className="auth__main" id="main">
        <div className="auth__card">
          <h1 className="auth__title">{title}</h1>
          {subtitle && <p className="auth__subtitle">{subtitle}</p>}
          {children}
          {footer && <p className="auth__footer">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
