import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate } from '../lib/dates.js';
import { statusFor } from '../lib/glucose.js';
import { StatusBadge } from './StatusBadge.jsx';

const PAGE_SIZE = 5;

export function HistoryPanel({ version }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api(`/readings?page=${page}&limit=${PAGE_SIZE}`)
      .then((res) => {
        if (cancelled) return;
        if (res.data.length === 0 && page > 1) setPage((p) => p - 1); // last item on a page was deleted
        else setData(res);
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [page, version]);

  const totalPages = data?.pagination.totalPages ?? 1;

  return (
    <>
      <div className="section-head">
        <div>
          <h2 id="history-title">History</h2>
          <p>{data ? `${data.pagination.total} readings, newest first` : 'All your readings'}</p>
        </div>
      </div>

      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!data && !error && <div className="skeleton skeleton--chart" aria-hidden="true" />}

      {data && data.data.length === 0 && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true">🗂️</div>
          <p className="empty__title">No readings yet.</p>
          <p>Everything you log will be listed here.</p>
        </div>
      )}

      {data && data.data.length > 0 && (
        <>
          <ul className="history">
            {data.data.map((r) => (
              <li key={r.id}>
                <div>
                  <p className="history__date">{formatDate(r.date)}</p>
                  <p className="history__slot">{r.slotLabel}</p>
                </div>
                <div className="report-list__value">
                  <strong>{r.value} <small>mg/dl</small></strong>
                  <StatusBadge status={statusFor(r.slot, r.value)} />
                </div>
              </li>
            ))}
          </ul>
          <nav className="pager" aria-label="History pages">
            <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Newer</button>
            <span aria-live="polite">Page {page} of {totalPages}</span>
            <button type="button" className="btn btn--ghost btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Older →</button>
          </nav>
        </>
      )}
    </>
  );
}
