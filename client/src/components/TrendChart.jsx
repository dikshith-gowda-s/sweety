import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';
import { formatDate } from '../lib/dates.js';

const PERIODS = [7, 30, 90];
const AXIS_TICK = { fill: '#a49db3', fontSize: 12 };

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tip">
      <p className="chart-tip__date">{formatDate(p.date)}</p>
      {p.count ? (
        <>
          <p><strong>{p.average.toFixed(1)}</strong> mg/dl average</p>
          <p className="chart-tip__muted">Low {p.lowest} · High {p.highest} · {p.count} reading{p.count > 1 ? 's' : ''}</p>
        </>
      ) : <p className="chart-tip__muted">No readings</p>}
    </div>
  );
}

export function TrendChart({ date, version, basePath = '/reports' }) {
  const [days, setDays] = useState(30);
  const [trend, setTrend] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api(`${basePath}/trend?date=${date}&days=${days}`)
      .then((data) => { if (!cancelled) setTrend(data); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [date, days, version, basePath]);

  const points = trend?.points ?? [];
  const logged = points.filter((p) => p.count > 0);
  const averages = logged.map((p) => p.average);

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="trend-title">Trend</h2>
          <p>Daily average, last {days} days</p>
        </div>
        <div className="tabs" role="group" aria-label="Chart period">
          {PERIODS.map((d) => (
            <button key={d} type="button" className="tab" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert--error" role="alert">{error}</div>}

      {!trend && !error && <div className="skeleton skeleton--chart" aria-hidden="true" />}

      {trend && logged.length === 0 && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true">📈</div>
          <p className="empty__title">No readings in this period yet.</p>
          <p>Log a few readings and your trend line will appear here.</p>
        </div>
      )}

      {trend && logged.length > 0 && (
        <>
          <div
            className="chart"
            role="img"
            aria-label={`Line chart of daily average glucose over the last ${days} days: ${logged.length} days with readings, daily averages from ${Math.min(...averages)} to ${Math.max(...averages)} mg/dl.`}
          >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
                <defs><linearGradient id="trendLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#a78bfa" /><stop offset="100%" stopColor="#ff4d8d" /></linearGradient></defs>
                <ReferenceArea y1={70} y2={180} fill="#4ade80" fillOpacity={0.08} ifOverflow="extendDomain" />
                <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => formatDate(d, { day: 'numeric', month: 'short' })}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis domain={[40, (dataMax) => Math.max(200, Math.ceil(dataMax / 40) * 40)]} tickCount={5} allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={48} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#ff4d8d', strokeOpacity: 0.25 }} />
                <Line
                  type="monotone"
                  dataKey="average"
                  stroke="url(#trendLine)"
                  strokeWidth={3}
                  dot={days <= 30 ? { r: 3, fill: '#ff4d8d', strokeWidth: 0 } : false}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-legend"><span className="chart-legend__band" aria-hidden="true" /> Shaded band: 70–180 mg/dl target range</p>
          <details className="chart-table">
            <summary>View as table</summary>
            <div className="chart-table__scroll">
              <table>
                <caption className="sr-only">Daily glucose summary, newest first</caption>
                <thead>
                  <tr><th scope="col">Date</th><th scope="col">Average</th><th scope="col">Lowest</th><th scope="col">Highest</th><th scope="col">Readings</th></tr>
                </thead>
                <tbody>
                  {[...logged].reverse().map((p) => (
                    <tr key={p.date}>
                      <th scope="row">{formatDate(p.date)}</th>
                      <td>{p.average.toFixed(1)}</td><td>{p.lowest}</td><td>{p.highest}</td><td>{p.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </>
  );
}
