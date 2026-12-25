import { useRef, useState } from 'react';
import { formatRange } from '../lib/dates.js';
import { statusFor } from '../lib/glucose.js';
import { StatusBadge } from './StatusBadge.jsx';
import { CountUp } from './CountUp.jsx';

const TABS = [
  { key: 'daily', label: 'Daily' },
  { key: 'monthToDate', label: 'Month to date' },
  { key: 'monthly', label: 'Last month' },
];

function Stat({ label, value, unit = 'mg/dl', main = false }) {
  return (
    <div className={`stat${main ? ' stat--main' : ''}`}>
      <p className="stat__label">{label}</p>
      <p className="stat__value"><CountUp value={value} />{unit && <span className="stat__unit">{unit}</span>}</p>
    </div>
  );
}

function Report({ report }) {
  const { stats } = report;
  return (
    <>
      <p className="report__range">{formatRange(report.range)}</p>
      {report.empty ? (
        <div className="empty">
          <div className="empty__art" aria-hidden="true">📊</div>
          <p className="empty__title">{report.message}</p>
          <p>Your summary appears here as soon as you log a reading.</p>
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat main label="Average" value={stats.average.toFixed(1)} />
            <Stat label="Highest" value={stats.highest} />
            <Stat label="Lowest" value={stats.lowest} />
            <Stat label="Readings" value={stats.count} unit="" />
          </div>
          {report.type === 'daily' && (
            <ul className="report-list" aria-label="Readings for this day">
              {report.readings.map((r) => (
                <li key={r.id}>
                  <span>{r.slotLabel}</span>
                  <span className="report-list__value">
                    <strong>{r.value} <small>mg/dl</small></strong>
                    <StatusBadge status={statusFor(r.slot, r.value)} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export function ReportsPanel({ reports }) {
  const [active, setActive] = useState('daily');
  const tabRefs = useRef({});

  // Arrow keys, Home and End move between tabs (the standard ARIA tabs pattern).
  function onKeyDown(e) {
    const i = TABS.findIndex((t) => t.key === active);
    let next = null;
    if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length];
    if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length];
    if (e.key === 'Home') next = TABS[0];
    if (e.key === 'End') next = TABS[TABS.length - 1];
    if (next) {
      e.preventDefault();
      setActive(next.key);
      tabRefs.current[next.key]?.focus();
    }
  }

  const report = reports?.[active];
  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="reports-title">Reports</h2>
          <p>Highest, lowest and average for each period.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Report period" onKeyDown={onKeyDown}>
          {TABS.map((t) => (
            <button
              key={t.key}
              ref={(el) => { tabRefs.current[t.key] = el; }}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-controls="report-panel"
              aria-selected={active === t.key}
              tabIndex={active === t.key ? 0 : -1}
              className="tab"
              onClick={() => setActive(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div id="report-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {report ? <Report report={report} /> : (
          <div className="stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton skeleton--stat" aria-hidden="true" />)}</div>
        )}
      </div>
    </>
  );
}
