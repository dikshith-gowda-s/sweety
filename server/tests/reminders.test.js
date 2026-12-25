import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { query } from '../src/db/pool.js';
import { runDailyReminder } from '../src/jobs/reminders.js';
import { signup } from '../src/services/authService.js';

const DATE = '2026-10-15';
const add = (auth, slot) =>
  request(app).post('/api/readings').set('Authorization', auth).send({ date: DATE, slot, value: 120 });
const logs = async () =>
  (await query('SELECT user_id, readings_count, missing_slots FROM reminder_logs ORDER BY user_id')).rows;

describe('Daily reminder job', () => {
  it('logs the missing slots for a patient with fewer than 4 readings', async () => {
    const { auth, user } = await newUser();
    await add(auth, 'morning_fasting');
    await add(auth, 'after_lunch');

    expect(await runDailyReminder(DATE)).toEqual({ date: DATE, usersReminded: 1, created: 1 });
    expect(await logs()).toEqual([
      { user_id: user.id, readings_count: 2, missing_slots: ['After breakfast', 'After dinner'] },
    ]);
  });

  it('reminds a patient with no readings at all', async () => {
    await newUser();
    await runDailyReminder(DATE);
    expect((await logs())[0]).toMatchObject({ readings_count: 0, missing_slots: ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'] });
  });

  it('skips patients who logged all 4 readings', async () => {
    const { auth } = await newUser();
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) await add(auth, slot);
    expect((await runDailyReminder(DATE)).usersReminded).toBe(0);
  });

  it('skips doctors', async () => {
    await signup({ name: 'Dr Rao', email: 'dr@test.com', password: 'Password123' }, 'doctor');
    expect((await runDailyReminder(DATE)).usersReminded).toBe(0);
  });

  it('is safe to run twice for the same day (job retries)', async () => {
    await newUser();
    expect((await runDailyReminder(DATE)).created).toBe(1);
    expect((await runDailyReminder(DATE)).created).toBe(0);
    expect(await logs()).toHaveLength(1);
  });
});
