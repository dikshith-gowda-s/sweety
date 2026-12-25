import { query } from '../db/pool.js';
import { addDays } from '../utils/dates.js';
import { SLOT_ORDER, toReading } from './readingsService.js';

export const REPORT_TYPES = ['daily', 'monthToDate', 'monthly'];

const EMPTY_MESSAGES = {
  daily: 'No readings for this day yet. Add one to see your summary.',
  monthToDate: 'No readings this month yet.',
  monthly: 'No readings last month.',
};

/** Example for 2026-10-15: daily 15 Oct, month-to-date 1-15 Oct, monthly 1-30 Sep. */
export function reportRanges(date) {
  const monthStart = `${date.slice(0, 8)}01`;
  const prevMonthEnd = addDays(monthStart, -1); // the day before the 1st = last day of previous month
  return {
    daily: { from: date, to: date },
    monthToDate: { from: monthStart, to: date },
    monthly: { from: `${prevMonthEnd.slice(0, 8)}01`, to: prevMonthEnd },
  };
}

async function statsFor(userId, { from, to }) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count, MAX(value) AS highest, MIN(value) AS lowest,
            ROUND(AVG(value)::numeric, 1) AS average
     FROM readings WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to],
  );
  const r = rows[0];
  return { count: r.count, highest: r.highest, lowest: r.lowest, average: r.average === null ? null : Number(r.average) };
}

export async function buildReport(userId, type, date) {
  const range = reportRanges(date)[type];
  const stats = await statsFor(userId, range);
  const report = {
    type,
    range,
    stats,
    empty: stats.count === 0,
    message: stats.count === 0 ? EMPTY_MESSAGES[type] : null,
  };
  if (type === 'daily') {
    const { rows } = await query(
      `SELECT * FROM readings WHERE user_id = $1 AND reading_date = $2 ORDER BY ${SLOT_ORDER}`,
      [userId, date],
    );
    report.readings = rows.map(toReading);
  }
  return report;
}

export async function buildAllReports(userId, date) {
  const [daily, monthToDate, monthly] = await Promise.all(REPORT_TYPES.map((t) => buildReport(userId, t, date)));
  return { date, daily, monthToDate, monthly };
}
