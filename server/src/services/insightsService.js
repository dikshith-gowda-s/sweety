import { query } from '../db/pool.js';
import { config } from '../config.js';
import { addDays, todayIn } from '../utils/dates.js';
import { SLOTS, statusOf } from '../constants/slots.js';
import { reportRanges } from './reportsService.js';

const avg = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const round1 = (n) => Math.round(n * 10) / 10;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const within = (r, { from, to }) => r.date >= from && r.date <= to;

function monthBounds(date) {
  const from = `${date.slice(0, 8)}01`;
  const nextMonth = `${addDays(from, 32).slice(0, 8)}01`;
  return { from, to: addDays(nextMonth, -1) };
}

const dayStatus = (average) => (average < 70 ? 'low' : average > 180 ? 'high' : 'ok');

function countStatuses(rows) {
  const counts = { low: 0, ok: 0, high: 0 };
  for (const r of rows) counts[statusOf(r.slot, r.value)] += 1;
  return counts;
}

/** "You / your" for the patient, "Asha / Asha's" when a doctor is looking. */
function voice(name) {
  if (!name) return { subj: 'You', poss: 'your', has: 'have' };
  const first = name.trim().split(/\s+/)[0];
  return { subj: first, poss: `${first}'s`, has: 'has' };
}

/** Month calendar, time in range, and plain-language insights for one user. */
export async function buildInsights(userId, date, { name } = {}) {
  const today = todayIn(config.timezone);
  const ranges = reportRanges(date);
  const month = monthBounds(date);
  const last30From = addDays(date, -29);
  const from = ranges.monthly.from < last30From ? ranges.monthly.from : last30From;
  const to = month.to < today ? month.to : today;

  const { rows } = await query(
    'SELECT reading_date AS date, slot, value FROM readings WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3',
    [userId, from, to],
  );

  // 1. Month calendar: every day of the selected month, coloured by its average.
  const byDay = new Map();
  for (const r of rows) {
    if (!within(r, month)) continue;
    if (!byDay.has(r.date)) byDay.set(r.date, []);
    byDay.get(r.date).push(r);
  }
  const days = [];
  for (let d = month.from; d <= month.to; d = addDays(d, 1)) {
    const dayRows = byDay.get(d) ?? [];
    const values = dayRows.map((r) => r.value);
    const slots = Object.fromEntries(SLOTS.map((s) => { const r = dayRows.find((x) => x.slot === s.key); return [s.key, r ? statusOf(r.slot, r.value) : null]; }));
    const average = values.length ? round1(avg(values)) : null;
    days.push({ date: d, count: values.length, average, status: average === null ? null : dayStatus(average), slots, future: d > today });
  }

  // 2. Time in range, using each slot's own target.
  const upTo = rows.filter((r) => r.date <= date);
  const timeInRange = {
    monthToDate: countStatuses(upTo.filter((r) => within(r, ranges.monthToDate))),
    monthly: countStatuses(upTo.filter((r) => within(r, ranges.monthly))),
  };

  // 3. Plain-language insights (simple rules, no guessing).
  const v = voice(name);
  const insights = [];
  const last30 = upTo.filter((r) => r.date >= last30From);

  const logged = new Set(upTo.map((r) => r.date));
  let streak = 0;
  for (let d = logged.has(date) ? date : addDays(date, -1); logged.has(d); d = addDays(d, -1)) streak += 1;
  if (streak >= 2) {
    insights.push({ id: 'streak', tone: 'good', icon: '🔥', text: `${v.subj} ${v.has} logged readings ${streak} days in a row.` });
  }

  const slotAverages = SLOTS
    .map((s) => ({ label: s.label, values: last30.filter((r) => r.slot === s.key).map((r) => r.value) }))
    .filter((x) => x.values.length >= 3)
    .map((x) => ({ label: x.label, average: avg(x.values) }));
  if (slotAverages.length >= 2) {
    const top = slotAverages.reduce((a, b) => (b.average > a.average ? b : a));
    insights.push({
      id: 'highest-slot', tone: 'info', icon: '📈',
      text: `${top.label} is usually ${v.poss} highest reading (average ${Math.round(top.average)} mg/dl over the last 30 days).`,
    });
  }

  const fasting = (range) => upTo.filter((r) => r.slot === 'morning_fasting' && within(r, range)).map((r) => r.value);
  const fastingNow = fasting(ranges.monthToDate);
  const fastingBefore = fasting(ranges.monthly);
  if (fastingNow.length >= 3 && fastingBefore.length >= 3) {
    const a = avg(fastingNow);
    const b = avg(fastingBefore);
    const change = Math.round(((a - b) / b) * 100);
    const numbers = `(${Math.round(a)} vs ${Math.round(b)} mg/dl)`;
    if (change <= -2) {
      insights.push({ id: 'fasting', tone: 'good', icon: '🌅', text: `${cap(v.poss)} fasting average this month is ${-change}% lower than last month ${numbers}.` });
    } else if (change >= 2) {
      insights.push({ id: 'fasting', tone: 'warn', icon: '🌅', text: `${cap(v.poss)} fasting average this month is ${change}% higher than last month ${numbers}.` });
    } else {
      insights.push({ id: 'fasting', tone: 'info', icon: '🌅', text: `${cap(v.poss)} fasting average is steady compared with last month ${numbers}.` });
    }
  }

  const lows = last30.filter((r) => statusOf(r.slot, r.value) === 'low').length;
  if (lows > 0) {
    insights.push({
      id: 'lows', tone: 'warn', icon: '⚠️',
      text: `${v.subj} had ${lows} low reading${lows > 1 ? 's' : ''} (below 70 mg/dl) in the last 30 days.${name ? '' : ' It is worth mentioning to your doctor.'}`,
    });
  }

  return { date, month: { ...month, days }, timeInRange, insights };
}
