export const APP_TIMEZONE = 'Asia/Kolkata';

export const todayISO = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const toDate = (iso) => new Date(`${iso}T12:00:00`);

export const formatDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  toDate(iso).toLocaleDateString('en-IN', opts);

export const formatLongDate = (iso) => formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });

export function formatRange({ from, to }) {
  return from === to ? formatDate(from) : `${formatDate(from, { day: 'numeric', month: 'short' })} – ${formatDate(to)}`;
}
