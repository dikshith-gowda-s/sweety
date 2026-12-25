import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { config } from '../src/config.js';
import { addDays, todayIn } from '../src/utils/dates.js';

const today = todayIn(config.timezone);
const post = (auth, body) => request(app).post('/api/readings').set('Authorization', auth).send(body);

describe('Readings', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/readings')).status).toBe(401);
  });

  it("adds a reading for today and returns the slot's label", async () => {
    const { auth } = await newUser();
    const res = await post(auth, { date: today, slot: 'after_lunch', value: 142 });
    expect(res.status).toBe(201);
    expect(res.body.reading).toMatchObject({ date: today, slot: 'after_lunch', slotLabel: 'After lunch', value: 142 });
  });

  it.each([[undefined], ['']])('asks for a value when it is missing (%j)', async (value) => {
    const { auth } = await newUser();
    const res = await post(auth, { date: today, slot: 'morning_fasting', value });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Please enter a glucose value.', field: 'value' });
  });

  it.each([[39], [601], [120.5], ['abc']])('rejects %j as out of range or not a whole number', async (value) => {
    const { auth } = await newUser();
    const res = await post(auth, { date: today, slot: 'morning_fasting', value });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects a future date', async () => {
    const { auth } = await newUser();
    const res = await post(auth, { date: addDays(today, 1), slot: 'morning_fasting', value: 100 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  it('allows only one reading per slot per day', async () => {
    const { auth } = await newUser();
    await post(auth, { date: today, slot: 'after_lunch', value: 140 });
    const res = await post(auth, { date: today, slot: 'after_lunch', value: 150 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  it('allows only 4 readings per day', async () => {
    const { auth } = await newUser();
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      expect((await post(auth, { date: today, slot, value: 110 })).status).toBe(201);
    }
    const res = await post(auth, { date: today, slot: 'after_dinner', value: 120 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  it('rejects an unknown slot', async () => {
    const { auth } = await newUser();
    const res = await post(auth, { date: today, slot: 'midnight', value: 100 });
    expect(res.body.error).toBe('Please choose a time slot.');
  });

  it("never shows, edits or deletes another user's reading", async () => {
    const owner = await newUser();
    const other = await newUser();
    const { body } = await post(owner.auth, { date: today, slot: 'after_dinner', value: 180 });
    const url = `/api/readings/${body.reading.id}`;

    expect((await request(app).get(url).set('Authorization', other.auth)).status).toBe(404);
    expect((await request(app).put(url).set('Authorization', other.auth).send({ value: 90 })).status).toBe(404);
    expect((await request(app).delete(url).set('Authorization', other.auth)).status).toBe(404);
    const list = await request(app).get('/api/readings').set('Authorization', other.auth);
    expect(list.body.data).toEqual([]);
  });

  it('edits a reading, and still applies the one-per-slot rule', async () => {
    const { auth } = await newUser();
    const { body } = await post(auth, { date: today, slot: 'morning_fasting', value: 110 });
    await post(auth, { date: today, slot: 'after_dinner', value: 160 });
    const url = `/api/readings/${body.reading.id}`;

    const ok = await request(app).put(url).set('Authorization', auth).send({ value: 95 });
    expect(ok.status).toBe(200);
    expect(ok.body.reading.value).toBe(95);

    const clash = await request(app).put(url).set('Authorization', auth).send({ slot: 'after_dinner' });
    expect(clash.status).toBe(409);
    expect(clash.body.error).toBe('You already have an After dinner reading for this date.');
  });

  it('deletes a reading', async () => {
    const { auth } = await newUser();
    const { body } = await post(auth, { date: today, slot: 'after_breakfast', value: 130 });
    const url = `/api/readings/${body.reading.id}`;
    expect((await request(app).delete(url).set('Authorization', auth)).status).toBe(204);
    expect((await request(app).get(url).set('Authorization', auth)).status).toBe(404);
  });

  it('paginates the list, newest first', async () => {
    const { auth } = await newUser();
    for (let i = 0; i < 25; i += 1) {
      await post(auth, { date: addDays(today, -i), slot: 'morning_fasting', value: 100 + i });
    }
    const first = await request(app).get('/api/readings?page=1&limit=20').set('Authorization', auth);
    expect(first.body.data).toHaveLength(20);
    expect(first.body.data[0].date).toBe(today);

    const second = await request(app).get('/api/readings?page=2&limit=20').set('Authorization', auth);
    expect(second.body.data).toHaveLength(5);
    expect(second.body.pagination).toEqual({ page: 2, limit: 20, total: 25, totalPages: 2 });
  });
});
