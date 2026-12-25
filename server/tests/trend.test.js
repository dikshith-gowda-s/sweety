import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';

async function seed(auth, rows) {
  for (const [date, slot, value] of rows) {
    await request(app).post('/api/readings').set('Authorization', auth).send({ date, slot, value });
  }
}

describe('Trend', () => {
  it('returns one point per day, with empty days as null', async () => {
    const { auth } = await newUser();
    await seed(auth, [
      ['2026-10-13', 'morning_fasting', 100],
      ['2026-10-13', 'after_lunch', 151],
      ['2026-10-15', 'morning_fasting', 120],
    ]);
    const res = await request(app).get('/api/reports/trend?date=2026-10-15&days=7').set('Authorization', auth);

    expect(res.body.range).toEqual({ from: '2026-10-09', to: '2026-10-15' });
    expect(res.body.points).toHaveLength(7);
    expect(res.body.points.find((p) => p.date === '2026-10-13')).toEqual({
      date: '2026-10-13', average: 125.5, lowest: 100, highest: 151, count: 2,
    });
    expect(res.body.points.find((p) => p.date === '2026-10-14')).toMatchObject({ average: null, count: 0 });
  });

  it('only allows 7, 30 or 90 days and falls back to 30', async () => {
    const { auth } = await newUser();
    const res = await request(app).get('/api/reports/trend?date=2026-10-15&days=1000').set('Authorization', auth);
    expect(res.body.days).toBe(30);
    expect(res.body.points).toHaveLength(30);
  });
});
