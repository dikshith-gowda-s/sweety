import { formatDate } from '../lib/dates.js';
import { STATUS } from '../lib/glucose.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATUS_WORDS = { ok: 'in range', high: 'high', low: 'low' };

function describe(day) {
  const name = formatDate(day.date, { day: 'numeric', month: 'long' });
  if (day.future) return `${name}: future`;
  if (!day.count) return `${name}: no readings`;
  return `${name}: average ${day.average} mg/dl, ${STATUS_WORDS[day.status]}, ${day.count} reading${day.count > 1 ? 's' : ''}`;
}

/** A month calendar: each day coloured by its average AND marked with an icon (never colour alone). */
export function MonthHeatmap({ month, selected, onSelect }) {
  const lead = (new Date(`${month.from}T12:00:00`).getDay() + 6) % 7; // weeks start on Monday

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="heatmap-title">{formatDate(month.from, { month: 'long', year: 'numeric' })}</h2>
          <p>Each day coloured by its average. Pick a day to open it.</p>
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
              <span>{Number(day.date.slice(8))}</span>
              {day.status && <span className="heat__mark" aria-hidden="true">{STATUS[day.status].icon}</span>}
            </button>
          </li>
        ))}
      </ol>
      <div className="heat-legend" aria-hidden="true">
        <span><i className="heat--ok" /> ✓ In range</span>
        <span><i className="heat--high" /> ↑ High</span>
        <span><i className="heat--low" /> ↓ Low</span>
        <span><i className="heat--none" /> No readings</span>
      </div>
    </>
  );
}
