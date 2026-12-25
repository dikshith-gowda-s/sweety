import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { PasswordField, TextField } from '../components/TextField.jsx';

const DEMOS = [
  { label: 'Patient demo', email: 'demo@sweety.app', password: 'Demo@12345' },
  { label: 'Doctor demo', email: 'doctor@sweety.app', password: 'Doctor@12345' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to see today's readings."
      footer={<>New to Sweety? <Link to="/signup">Create an account</Link></>}
    >
      <form className="form" onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error" role="alert">{error}</div>}
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="demo-label">Or try a demo account</p>
      <div className="demo-row">
        {DEMOS.map((d) => (
          <button
            key={d.label}
            type="button"
            className="btn btn--ghost"
            onClick={() => { setEmail(d.email); setPassword(d.password); setError(''); }}
          >
            {d.label}
          </button>
        ))}
      </div>
    </AuthLayout>
  );
}
