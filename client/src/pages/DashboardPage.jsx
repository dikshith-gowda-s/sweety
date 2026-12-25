import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { AppHeader } from '../components/AppHeader.jsx';
import { GlucoseGauge } from '../components/GlucoseGauge.jsx';
import { HistoryPanel } from '../components/HistoryPanel.jsx';
import { InsightsBoard } from '../components/InsightsBoard.jsx';
import { Modal } from '../components/Modal.jsx';
import { ReadAloud } from '../components/ReadAloud.jsx';
import { ReadingForm } from '../components/ReadingForm.jsx';
import { ReportsPanel } from '../components/ReportsPanel.jsx';
import { ShareWithDoctor } from '../components/ShareWithDoctor.jsx';
import { SlotCard } from '../components/SlotCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { SLOTS } from '../lib/glucose.js';
import { formatLongDate, todayISO } from '../lib/dates.js';
import { shortName } from '../lib/names.js';

// The chart library is large, so it is only downloaded when the dashboard needs it.
const TrendChart = lazy(() => import('../components/TrendChart.jsx').then((m) => ({ default: m.TrendChart })));

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // { mode: 'add', slot } or { mode: 'edit', reading }
  const [version, setVersion] = useState(0); // bumps after every change so every panel refreshes
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latestRequest.current; // ignore slow answers for a date we already left
    setError('');
    try {
      const data = await api(`/reports?date=${date}`);
      if (id === latestRequest.current) setReports(data);
    } catch (err) {
      if (id === latestRequest.current) setError(err.message);
    }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const current = reports?.date === date ? reports : null;
  const readings = current ? current.daily.readings : null;
  const bySlot = Object.fromEntries((readings ?? []).map((r) => [r.slot, r]));
  const count = readings?.length ?? 0;
  const latest = readings?.length ? readings[readings.length - 1] : null;
  const isToday = date === today;

  async function save(values) {
    const isEdit = editing.mode === 'edit';
    if (isEdit) await api(`/readings/${editing.reading.id}`, { method: 'PUT', body: values });
    else await api('/readings', { method: 'POST', body: values });
    setEditing(null);
    setVersion((v) => v + 1);
    toast(isEdit ? 'Reading updated' : 'Reading saved');
    if (values.date !== date) setDate(values.date);
    else load();
  }

  async function remove(reading) {
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      setVersion((v) => v + 1);
      toast('Reading deleted');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function changeDate(e) {
    const next = e.target.value;
    if (next && next <= today) setDate(next);
  }

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AppHeader />
      <main id="main" className="container page">
        <section className="hero-card hero-card--main" aria-labelledby="hero-title">
          <div>
            <p className="eyebrow">{isToday ? `Today · ${formatLongDate(today)}` : `Viewing ${formatLongDate(date)}`}</p>
            <h1 id="hero-title">{greeting()}, {shortName(user.name)} 👋</h1>
            <div className="progress">
              <p className="progress__label">{count} of 4 readings logged {isToday ? 'today' : 'on this day'}</p>
              <div className="progress__track" role="progressbar" aria-label="Readings logged" aria-valuemin={0} aria-valuemax={4} aria-valuenow={count}>
                <div className="progress__fill" style={{ width: `${(count / 4) * 100}%` }} />
              </div>
            </div>
            <div className="hero-card__actions">
              <button
                type="button"
                className="btn btn--light"
                onClick={() => setEditing({ mode: 'add', slot: SLOTS.find((s) => !bySlot[s.key])?.key ?? '' })}
              >
                + Add reading
              </button>
              <ReadAloud reports={current} isToday={isToday} />
              <div className="date-control">
                <label htmlFor="view-date">Date</label>
                <input id="view-date" type="date" value={date} max={today} onChange={changeDate} />
              </div>
              {!isToday && <button type="button" className="btn btn--glass" onClick={() => setDate(today)}>Back to today</button>}
            </div>
          </div>
          <GlucoseGauge key={latest?.id ?? 'none'} reading={latest} isToday={isToday} loading={readings === null} />
        </section>

        {error && (
          <div className="alert alert--error" role="alert">
            {error}
            <button type="button" className="btn btn--ghost btn--sm" onClick={load}>Try again</button>
          </div>
        )}

        <section aria-labelledby="slots-title">
          <div className="section-head">
            <div>
              <h2 id="slots-title">Readings</h2>
              <p>{formatLongDate(date)}</p>
            </div>
          </div>
          <div className="slots">
            {readings === null
              ? SLOTS.map((s) => <div key={s.key} className="skeleton" aria-hidden="true" />)
              : SLOTS.map((slot) => {
                const reading = bySlot[slot.key];
                return (
                  <SlotCard
                    key={`${slot.key}-${reading?.id ?? 'empty'}`}
                    slot={slot}
                    reading={reading}
                    onAdd={() => setEditing({ mode: 'add', slot: slot.key })}
                    onEdit={() => setEditing({ mode: 'edit', reading })}
                    onDelete={() => remove(reading)}
                  />
                );
              })}
          </div>
        </section>

        <InsightsBoard date={date} version={version} onSelectDate={setDate} />

        <section className="card" aria-labelledby="reports-title">
          <ReportsPanel reports={current} />
        </section>

        <div className="grid-2">
          <section className="card" aria-labelledby="trend-title">
            <Suspense fallback={<div className="skeleton skeleton--chart" aria-hidden="true" />}>
              <TrendChart date={date} version={version} />
            </Suspense>
          </section>
          <section className="card" aria-labelledby="history-title">
            <HistoryPanel version={version} />
          </section>
        </div>

        <section className="card" aria-labelledby="share-title">
          <ShareWithDoctor />
        </section>

        <p className="note">
          Target ranges are general guidance (fasting 70–130, after meals 70–180 mg/dl), not medical advice.
          Please follow the targets your doctor gives you.
        </p>
      </main>

      <Modal open={Boolean(editing)} title={editing?.mode === 'edit' ? 'Edit reading' : 'Add a reading'} onClose={() => setEditing(null)}>
        {editing && (
          <ReadingForm
            today={today}
            initial={editing.mode === 'edit' ? editing.reading : { date, slot: editing.slot }}
            submitLabel={editing.mode === 'edit' ? 'Save changes' : 'Save reading'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </>
  );
}
