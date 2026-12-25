import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { signup } from '../src/services/authService.js';
import { config } from '../src/config.js';
import { addDays, todayIn } from '../src/utils/dates.js';

const DATA = [
  ['2026-09-10', 'morning_fasting', 120],
  ['2026-09-11', 'morning_fasting', 120],
  ['2026-09-12', 'morning_fasting', 120],
  ['2026-10-13', 'morning_fasting', 108],
  ['2026-10-14', 'morning_fasting', 108],
  ['2026-10-15', 'morning_fasting', 108],
  ['2026-10-13', 'after_lunch', 200],
  ['2026-10-14', 'after_lunch', 200],
  ['2026-10-15', 'after_lunch', 200],
  ['2026-10-14', 'after_dinner', 65],
];

async function seed(auth) {
  for (const [date, slot, value] of DATA) {
    await request(app).post('/api/readings').set('Authorization', auth).send({ date, slot, value });
  }
}
const get = (auth, url) => request(app).get(url).set('Authorization', auth);

describe('Insights', () => {
  it('builds a calendar for the whole month', async () => {
    const { auth } = await newUser();
    await seed(auth);
    const { body } = await get(auth, '/api/reports/insights?date=2026-10-15');

    expect(body.month).toMatchObject({ from: '2026-10-01', to: '2026-10-31' });
    expect(body.month.days).toHaveLength(31);
    expect(body.month.days.find((d) => d.date === '2026-10-14')).toMatchObject({
      date: '2026-10-14', count: 3, average: 124.3, status: 'ok', future: false,
    });
    expect(body.month.days[0]).toMatchObject({ count: 0, average: null, status: null });
  });

  it('counts time in range with each slot target', async () => {
    const { auth } = await newUser();
    await seed(auth);
    const { body } = await get(auth, '/api/reports/insights?date=2026-10-15');
    expect(body.timeInRange).toEqual({
      monthToDate: { low: 1, ok: 3, high: 3 },
      monthly: { low: 0, ok: 3, high: 0 },
    });
  });

  it('writes plain-language insights', async () => {
    const { auth } = await newUser();
    await seed(auth);
    const { body } = await get(auth, '/api/reports/insights?date=2026-10-15');
    expect(body.insights.map((i) => i.text)).toEqual([
      'You have logged readings 3 days in a row.',
      'After lunch is usually your highest reading (average 200 mg/dl over the last 30 days).',
      'Your fasting average this month is 10% lower than last month (108 vs 120 mg/dl).',
      'You had 1 low reading (below 70 mg/dl) in the last 30 days. It is worth mentioning to your doctor.',
    ]);
  });

  it('shows nothing made-up for a new user', async () => {
    const { auth } = await newUser();
    const { body } = await get(auth, '/api/reports/insights?date=2026-10-15');
    expect(body.insights).toEqual([]);
    expect(body.timeInRange.monthToDate).toEqual({ low: 0, ok: 0, high: 0 });
  });

  it('marks days after today as future', async () => {
    const { auth } = await newUser();
    const today = todayIn(config.timezone);
    const { body } = await get(auth, '/api/reports/insights');
    const tomorrow = body.month.days.find((d) => d.date === addDays(today, 1));
    if (tomorrow) expect(tomorrow.future).toBe(true);
    expect(body.month.days.find((d) => d.date === today).future).toBe(false);
  });

  it('talks about the patient by name in the doctor view', async () => {
    const patient = await newUser({ name: 'Asha Rao' });
    await seed(patient.auth);
    const { token, user } = await signup({ name: 'Dr Iyer', email: 'iyer@test.com', password: 'Password123' }, 'doctor');
    await request(app).post('/api/sharing').set('Authorization', patient.auth).send({ email: user.email });

    const { body } = await get(`Bearer ${token}`, `/api/doctor/patients/${patient.user.id}/reports/insights?date=2026-10-15`);
    expect(body.insights[0].text).toBe('Asha has logged readings 3 days in a row.');
    expect(body.insights.at(-1).text).toBe('Asha had 1 low reading (below 70 mg/dl) in the last 30 days.');
  });
});
