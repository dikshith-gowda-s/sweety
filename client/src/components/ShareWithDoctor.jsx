import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { TextField } from './TextField.jsx';
import { useToast } from './Toast.jsx';

export function ShareWithDoctor() {
  const toast = useToast();
  const [doctors, setDoctors] = useState(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api('/sharing').then((d) => setDoctors(d.doctors)).catch((err) => setError(err.message));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError("Please enter your doctor's email.");
      return;
    }
    setBusy(true);
    try {
      const { doctor } = await api('/sharing', { method: 'POST', body: { email: email.trim() } });
      toast(`${doctor.name} can now see your reports`);
      setEmail('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function stopSharing(doctor) {
    try {
      await api(`/sharing/${doctor.id}`, { method: 'DELETE' });
      toast(`${doctor.name} can no longer see your reports`);
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="share-title">Share with your doctor</h2>
          <p>Your doctor can view your reports but can't change anything. You can stop sharing at any time.</p>
        </div>
      </div>
      <form className="share-form" onSubmit={onSubmit} noValidate>
        <TextField
          label="Doctor's email"
          type="email"
          autoComplete="off"
          placeholder="doctor@clinic.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError(''); }}
          error={error}
        />
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Sharing…' : 'Share reports'}</button>
      </form>
      {doctors?.length > 0 && (
        <ul className="history share-list" aria-label="Doctors who can see your reports">
          {doctors.map((d) => (
            <li key={d.id}>
              <div>
                <p className="history__date">{d.name}</p>
                <p className="history__slot">{d.email}</p>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => stopSharing(d)} aria-label={`Stop sharing with ${d.name}`}>
                Stop sharing
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
