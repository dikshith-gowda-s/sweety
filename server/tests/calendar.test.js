import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';

describe('Calendar slots', () => {
  it('shows the status of each slot inside a calendar day', async () => {
    const { auth } = await newUser();
    for (const [slot, value] of [['morning_fasting', 108], ['after_lunch', 200], ['after_dinner', 65]]) {
      await request(app).post('/api/readings').set('Authorization', auth).send({ date: '2026-10-14', slot, value });
    }
    const { body } = await request(app).get('/api/reports/insights?date=2026-10-15').set('Authorization', auth);
    const day = body.month.days.find((d) => d.date === '2026-10-14');
    expect(day.slots).toEqual({ morning_fasting: 'ok', after_breakfast: null, after_lunch: 'high', after_dinner: 'low' });
  });
});
