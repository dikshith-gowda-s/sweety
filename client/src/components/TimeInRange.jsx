import { useEffect, useState } from 'react';
import { STATUS } from '../lib/glucose.js';
import { CountUp } from './CountUp.jsx';

const R = 52;
const C = 2 * Math.PI * R;
const SEGMENTS = [
  { key: 'ok', color: '#4ade80', label: 'In range' },
  { key: 'high', color: '#fbbf24', label: 'High' },
  { key: 'low', color: '#60a5fa', label: 'Low' },
];
const PERIODS = [
  { key: 'monthToDate', label: 'This month' },
  { key: 'monthly', label: 'Last month' },
];

const totalOf = (t) => t.low + t.ok + t.high;

/** Animated donut of low / in range / high, plus a this-month vs last-month comparison. */
export function TimeInRange({ data }) {
  const [period, setPeriod] = useState('monthToDate');
  const [ready, setReady] = useState(false); // start at 0 so the ring animates in

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const t = data[period];
  const total = totalOf(t);
  const pct = (n, of = total) => (of ? Math.round((n / of) * 100) : 0);
  let offset = 0;

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="tir-title">Time in range</h2>
          <p>Share of readings inside each slot's target.</p>
        </div>
        <div className="tabs" role="group" aria-label="Time in range period">
          {PERIODS.map((p) => (
            <button key={p.key} type="button" className="tab" aria-pressed={period === p.key} onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {total === 0 ? (
        <div className="empty">
          <div className="empty__art" aria-hidden="true">🍩</div>
          <p className="empty__title">No readings in this period yet.</p>
        </div>
      ) : (
        <div className="tir">
          <svg
            viewBox="0 0 140 140"
            className="tir__ring"
            role="img"
            aria-label={`${pct(t.ok)}% in range, ${pct(t.high)}% high, ${pct(t.low)}% low, from ${total} readings`}
          >
            <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="16" />
            {SEGMENTS.map((s) => {
              const length = (t[s.key] / total) * C;
              const circle = (
                <circle
                  key={s.key}
                  className="tir__seg"
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="16"
                  strokeDasharray={`${ready ? length : 0} ${C}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 70 70)"
                />
              );
              offset += length;
              return circle;
            })}
            <text x="70" y="68" textAnchor="middle" className="tir__pct"><CountUp value={pct(t.ok)} />%</text>
            <text x="70" y="88" textAnchor="middle" className="tir__label">in range</text>
          </svg>
          <ul className="tir__legend">
            {SEGMENTS.map((s) => (
              <li key={s.key}>
                <span className="tir__dot" style={{ background: s.color }} aria-hidden="true" />
                <span><span aria-hidden="true">{STATUS[s.key].icon}</span> {s.label}</span>
                <strong>{pct(t[s.key])}%</strong>
                <span className="tir__count">{t[s.key]} readings</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tir-compare" role="group" aria-label="This month compared with last month">
        {PERIODS.map((p) => {
          const d = data[p.key];
          const n = totalOf(d);
          return (
            <div key={p.key} className="tir-compare__row">
              <span className="tir-compare__label">{p.label}</span>
              <span className="tir-compare__bar" aria-hidden="true">
                {n > 0 && SEGMENTS.map((s) => (
                  <i key={s.key} style={{ width: ready ? `${(d[s.key] / n) * 100}%` : '0%', background: s.color }} />
                ))}
              </span>
              <span className="tir-compare__value">{n ? `${pct(d.ok, n)}% in range` : 'No data'}</span>
            </div>
          );
        })}
      </div>
      <p className="tir__note">Many care teams aim for more than 70% of readings in range. Follow your doctor's advice.</p>
    </>
  );
}
