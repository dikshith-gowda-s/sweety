import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { MonthHeatmap } from './MonthHeatmap.jsx';
import { TimeInRange } from './TimeInRange.jsx';
import { Month3DCard } from './Month3DCard.jsx';

const TAGS = { good: 'Good news', warn: 'Heads up', info: 'Pattern' };

/** Makes the key numbers stand out: "55 days", "5%", "173 mg/dl". */
const emphasise = (text) =>
  text.split(/(\d+(?:\.\d+)?(?:%| mg\/dl| days)?)/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

function InsightsList({ insights }) {
  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="insights-title">Insights</h2>
          <p>Simple patterns from the readings. Not medical advice.</p>
        </div>
      </div>
      {insights.length === 0 ? (
        <p className="muted">Log a few more readings to see insights here.</p>
      ) : (
        <ul className="insights">
          {insights.map((i) => (
            <li key={i.id} className={`insight insight--${i.tone}`}>
              <span className="insight__icon" aria-hidden="true">{i.icon}</span>
              <div>
                <p className="insight__tag">{TAGS[i.tone]}</p>
                <p className="insight__text">{emphasise(i.text)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Insights, month calendar and time-in-range ring, from one API call. */
export function InsightsBoard({ basePath = '/reports', date, version, onSelectDate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api(`${basePath}/insights?date=${date}`)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [basePath, date, version]);

  if (error) return <div className="alert alert--error" role="alert">{error}</div>;
  if (!data) return <div className="skeleton skeleton--chart" aria-hidden="true" />;

  return (
    <>
      <section className="card" aria-labelledby="insights-title">
        <InsightsList insights={data.insights} />
      </section>
      <Month3DCard month={data.month} selected={date} onSelect={onSelectDate} />
      <div className="grid-2 grid-2--even">
        <section className="card" aria-labelledby="heatmap-title">
          <MonthHeatmap month={data.month} selected={date} onSelect={onSelectDate} />
        </section>
        <section className="card" aria-labelledby="tir-title">
          <TimeInRange data={data.timeInRange} />
        </section>
      </div>
    </>
  );
}
