import { formatDate } from '../lib/dates.js';
import { SLOTS } from '../lib/glucose.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WORDS = { ok: 'in range', high: 'high', low: 'low' };

function describe(day) {
  const name = formatDate(day.date, { day: 'numeric', month: 'long' });
  if (day.future) return `${name}: future`;
  if (!day.count) return `${name}: no readings`;
  const base = `${name}: average ${day.average} mg/dl, ${WORDS[day.status]}, ${day.count} reading${day.count > 1 ? 's' : ''}`;
  if (!day.slots) return base;
  const details = SLOTS.map((s) => `${s.label} ${day.slots[s.key] ? WORDS[day.slots[s.key]] : 'not logged'}`).join(', ');
  return `${base}. ${details}`;
}

/** Month calendar: every day shows 4 bars (one per slot), each coloured by its own status. */
export function MonthHeatmap({ month, selected, onSelect }) {
  const lead = (new Date(`${month.from}T12:00:00`).getDay() + 6) % 7; // weeks start on Monday

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="heatmap-title">{formatDate(month.from, { month: 'long', year: 'numeric' })}</h2>
          <p>Every day shows 4 bars: fasting, breakfast, lunch, dinner. Pick a day to open it.</p>
        </div>
      </div>
      <div className="heatmap__weekdays" aria-hidden="true">
        {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
      </div>
      <ol className="heatmap" aria-label="Days of the month">
        {Array.from({ length: lead }, (_, i) => <li key={`blank-${i}`} aria-hidden="true" />)}
        {month.days.map((day) => (
          <li key={day.date}>
            <button
              type="button"
              className={`heat heat--${day.future ? 'future' : day.status ?? 'none'}`}
              disabled={day.future}
              aria-current={day.date === selected ? 'date' : undefined}
              aria-label={describe(day)}
              title={describe(day)}
              onClick={() => onSelect(day.date)}
            >
              <span className="heat__day">{Number(day.date.slice(8))}</span>
              {!day.future && day.count > 0 && (
                <span className="heat__bars" aria-hidden="true">
                  {SLOTS.map((s) => <i key={s.key} className={`heat__bar heat__bar--${day.slots?.[s.key] ?? 'empty'}`} />)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
      <div className="heat-legend" aria-hidden="true">
        <span><i className="heat__bar heat__bar--ok" /> In range</span>
        <span><i className="heat__bar heat__bar--high" /> High</span>
        <span><i className="heat__bar heat__bar--low" /> Low</span>
        <span><i className="heat__bar heat__bar--empty" /> Not logged</span>
      </div>
    </>
  );
}
