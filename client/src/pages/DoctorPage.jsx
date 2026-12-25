import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { AppHeader } from '../components/AppHeader.jsx';
import { ReportsPanel } from '../components/ReportsPanel.jsx';
import { InsightsBoard } from '../components/InsightsBoard.jsx';
import { todayISO } from '../lib/dates.js';

const TrendChart = lazy(() => import('../components/TrendChart.jsx').then((m) => ({ default: m.TrendChart })));

const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function DoctorPage() {
  const { user } = useAuth();
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [patients, setPatients] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/doctor/patients')
      .then((d) => {
        setPatients(d.patients);
        setSelectedId((id) => id ?? d.patients[0]?.id ?? null);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selectedId) return undefined;
    let cancelled = false;
    setError('');
    api(`/doctor/patients/${selectedId}/reports?date=${date}`)
      .then((d) => { if (!cancelled) setReports(d); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [selectedId, date]);

  const selected = patients?.find((p) => p.id === selectedId);
  const current = reports?.date === date ? reports : null;

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AppHeader />
      <main id="main" className="container page">
        <section className="hero-card hero-card--doctor" aria-labelledby="hero-title">
          <div>
            <p className="eyebrow">Doctor view · read only</p>
            <h1 id="hero-title">Hello, {user.name} 🩺</h1>
            <p>
              {patients
                ? `${patients.length} patient${patients.length === 1 ? '' : 's'} share${patients.length === 1 ? 's' : ''} their readings with you.`
                : 'Loading your patients…'}
            </p>
          </div>
          <div className="hero-card__tools">
            <div className="date-control">
              <label htmlFor="doctor-date">Date</label>
              <input
                id="doctor-date"
                type="date"
                value={date}
                max={today}
                onChange={(e) => { if (e.target.value && e.target.value <= today) setDate(e.target.value); }}
              />
            </div>
          </div>
        </section>

        {error && <div className="alert alert--error" role="alert">{error}</div>}

        {patients && patients.length === 0 && (
          <section className="card">
            <div className="empty">
              <div className="empty__art" aria-hidden="true">🩺</div>
              <p className="empty__title">No patients yet.</p>
              <p>When a patient shares their reports with {user.email}, they will appear here.</p>
            </div>
          </section>
        )}

        {patients && patients.length > 0 && (
          <div className="doctor-layout">
            <section className="card" aria-labelledby="patients-title">
              <h2 id="patients-title" className="card__title">Patients</h2>
              <ul className="patient-list">
                {patients.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="patient"
                      aria-current={p.id === selectedId ? 'true' : undefined}
                      onClick={() => setSelectedId(p.id)}
                    >
                      <span className="patient__avatar" aria-hidden="true">{initials(p.name)}</span>
                      <span>
                        <span className="patient__name">{p.name}</span>
                        <span className="patient__meta">{p.todayCount} of 4 readings today</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <div className="doctor-main">
              <InsightsBoard key={selectedId} basePath={`/doctor/patients/${selectedId}/reports`} date={date} onSelectDate={setDate} />
              <section className="card" aria-labelledby="reports-title">
                {selected && <p className="eyebrow eyebrow--muted">{selected.name} · {selected.email}</p>}
                <ReportsPanel key={selectedId} reports={current} />
              </section>
              <section className="card" aria-labelledby="trend-title">
                <Suspense fallback={<div className="skeleton skeleton--chart" aria-hidden="true" />}>
                  <TrendChart key={selectedId} date={date} basePath={`/doctor/patients/${selectedId}/reports`} />
                </Suspense>
              </section>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
