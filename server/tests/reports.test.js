import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { config } from '../src/config.js';
import { addDays, todayIn } from '../src/utils/dates.js';
import { reportRanges } from '../src/services/reportsService.js';

async function seed(auth, rows) {
  for (const [date, slot, value] of rows) {
    const res = await request(app).post('/api/readings').set('Authorization', auth).send({ date, slot, value });
    expect(res.status).toBe(201);
  }
}

const get = (auth, url) => request(app).get(url).set('Authorization', auth);

// The assignment's own example: selected date 15 Oct 2026.
const EXAMPLE = [
  ['2026-08-31', 'after_dinner', 500], // outside every range
  ['2026-09-01', 'morning_fasting', 100], // monthly
  ['2026-09-30', 'after_dinner', 200], // monthly
  ['2026-10-01', 'morning_fasting', 90], // month-to-date
  ['2026-10-15', 'after_lunch', 145], // daily + month-to-date
  ['2026-10-15', 'morning_fasting', 110], // daily + month-to-date
  ['2026-10-16', 'morning_fasting', 300], // after the selected date: outside
];

describe('Reports', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/reports')).status).toBe(401);
  });

  it('matches the assignment example for 15 Oct 2026', async () => {
    const { auth } = await newUser();
    await seed(auth, EXAMPLE);
    const res = await get(auth, '/api/reports?date=2026-10-15');
    expect(res.status).toBe(200);

    const { daily, monthToDate, monthly } = res.body;
    expect(daily.range).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    expect(daily.stats).toEqual({ count: 2, highest: 145, lowest: 110, average: 127.5 });
    expect(daily.readings.map((r) => r.slotLabel)).toEqual(['Morning (fasting)', 'After lunch']);

    expect(monthToDate.range).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(monthToDate.stats).toEqual({ count: 3, highest: 145, lowest: 90, average: 115 });

    expect(monthly.range).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    expect(monthly.stats).toEqual({ count: 2, highest: 200, lowest: 100, average: 150 });
  });

  it('serves each report on its own URL too', async () => {
    const { auth } = await newUser();
    await seed(auth, EXAMPLE);
    const mtd = await get(auth, '/api/reports/month-to-date?date=2026-10-15');
    expect(mtd.body.type).toBe('monthToDate');
    expect(mtd.body.stats.count).toBe(3);
    expect((await get(auth, '/api/reports/monthly?date=2026-10-15')).body.stats.count).toBe(2);
    expect((await get(auth, '/api/reports/daily?date=2026-10-15')).body.readings).toHaveLength(2);
  });

  it('rounds the average to 1 decimal', async () => {
    const { auth } = await newUser();
    await seed(auth, [
      ['2026-11-10', 'morning_fasting', 100],
      ['2026-11-10', 'after_breakfast', 101],
      ['2026-11-10', 'after_lunch', 101],
    ]);
    const res = await get(auth, '/api/reports/daily?date=2026-11-10');
    expect(res.body.stats.average).toBe(100.7); // 100.666... -> 100.7
  });

  it('returns a friendly empty state', async () => {
    const { auth } = await newUser();
    const res = await get(auth, '/api/reports/daily?date=2026-10-15');
    expect(res.body).toMatchObject({
      empty: true,
      stats: { count: 0, highest: null, lowest: null, average: null },
      message: 'No readings for this day yet. Add one to see your summary.',
      readings: [],
    });
  });

  it("never counts another user's readings", async () => {
    const owner = await newUser();
    const other = await newUser();
    await seed(owner.auth, EXAMPLE);
    const res = await get(other.auth, '/api/reports?date=2026-10-15');
    expect(res.body.monthToDate.stats.count).toBe(0);
  });

  it('handles year boundaries and leap years', () => {
    expect(reportRanges('2026-01-05').monthly).toEqual({ from: '2025-12-01', to: '2025-12-31' });
    expect(reportRanges('2024-03-10').monthly).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(reportRanges('2026-03-31').monthToDate).toEqual({ from: '2026-03-01', to: '2026-03-31' });
  });

  it('defaults to today and rejects bad or future dates', async () => {
    const { auth } = await newUser();
    const today = todayIn(config.timezone);
    expect((await get(auth, '/api/reports')).body.date).toBe(today);
    expect((await get(auth, '/api/reports?date=2026-02-30')).body.error).toBe('Please choose a valid date.');
    expect((await get(auth, `/api/reports?date=${addDays(today, 1)}`)).body.error).toBe('Date cannot be in the future.');
  });

  it('returns 404 for an unknown report type', async () => {
    const { auth } = await newUser();
    expect((await get(auth, '/api/reports/weekly')).status).toBe(404);
  });
});
