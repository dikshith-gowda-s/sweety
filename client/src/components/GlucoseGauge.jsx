import { useEffect, useState } from 'react';
import { slotByKey, statusFor, STATUS } from '../lib/glucose.js';
import { CountUp } from './CountUp.jsx';

const MIN = 40;
const MAX = 300;
const CX = 120;
const CY = 124;
const R = 92;

const clamp = (v) => Math.min(MAX, Math.max(MIN, v));
const angle = (v) => Math.PI * (1 - (clamp(v) - MIN) / (MAX - MIN)); // 40 -> left, 300 -> right
const point = (v, r = R) => [CX + r * Math.cos(angle(v)), CY - r * Math.sin(angle(v))];
function arc(a, b) {
  const [x1, y1] = point(a);
  const [x2, y2] = point(b);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** A speedometer-style dial for the latest reading. Zones follow that slot's own target. */
export function GlucoseGauge({ reading, isToday, loading }) {
  const [ready, setReady] = useState(false); // start at the left so the needle swings in

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const target = reading ? slotByKey(reading.slot).target : { min: 70, max: 180 };
  const status = reading ? statusFor(reading.slot, reading.value) : null;
  const degrees = reading && ready ? ((clamp(reading.value) - MIN) / (MAX - MIN)) * 180 : 0;
  const when = isToday ? 'today' : 'on this day';
  const label = reading
    ? `Latest reading ${when}: ${reading.value} mg/dl, ${reading.slotLabel}, ${STATUS[status].label}. Target ${target.min} to ${target.max} mg/dl.`
    : `No readings ${when} yet.`;

  return (
    <figure className="gauge" role="img" aria-label={loading ? 'Loading latest reading' : label}>
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <path d={arc(MIN, MAX)} className="gauge__track" />
        {reading && (
          <>
            <path d={arc(MIN, target.min)} className="gauge__zone gauge__zone--low" />
            <path d={arc(target.min, target.max)} className="gauge__zone gauge__zone--ok" />
            <path d={arc(target.max, MAX)} className="gauge__zone gauge__zone--high" />
            {[target.min, target.max].map((v) => {
              const [x, y] = point(v, R + 18);
              return <text key={v} x={x} y={y} textAnchor="middle" className="gauge__tick">{v}</text>;
            })}
            <g className="gauge__needle" style={{ transform: `rotate(${degrees}deg)` }}>
              <line x1={CX} y1={CY} x2={CX - R + 22} y2={CY} />
              <circle cx={CX} cy={CY} r="7" />
            </g>
          </>
        )}
      </svg>
      <figcaption className="gauge__caption">
        {loading && <span className="gauge__value">…</span>}
        {!loading && reading && (
          <>
            <span className="gauge__value"><CountUp value={reading.value} /><small> mg/dl</small></span>
            <span className="gauge__meta">Latest · {reading.slotLabel}</span>
            <span className={`badge badge--${status}`}><span aria-hidden="true">{STATUS[status].icon}</span> {STATUS[status].label}</span>
          </>
        )}
        {!loading && !reading && (
          <>
            <span className="gauge__value">—</span>
            <span className="gauge__meta">No readings {when} yet</span>
          </>
        )}
      </figcaption>
    </figure>
  );
}
