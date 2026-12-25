import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { cachedReport, invalidateUserReports, setCacheClient } from '../src/cache/cache.js';

/** A tiny in-memory stand-in for Redis (get / set / incr). */
function fakeRedis() {
  const store = new Map();
  return {
    store,
    get: async (k) => store.get(k) ?? null,
    set: async (k, v) => { store.set(k, v); return 'OK'; },
    incr: async (k) => { const n = Number(store.get(k) ?? 0) + 1; store.set(k, String(n)); return n; },
  };
}

afterEach(() => setCacheClient(null));

describe('Report cache', () => {
  it('computes once, then serves from the cache', async () => {
    setCacheClient(fakeRedis());
    const compute = vi.fn().mockResolvedValue({ avg: 120 });

    expect(await cachedReport(1, 'daily:2026-10-15', compute)).toEqual({ value: { avg: 120 }, cache: 'MISS' });
    expect(await cachedReport(1, 'daily:2026-10-15', compute)).toEqual({ value: { avg: 120 }, cache: 'HIT' });
    expect(compute).toHaveBeenCalledTimes(1);
  });

  it('recomputes after the user reports are invalidated', async () => {
    setCacheClient(fakeRedis());
    const compute = vi.fn().mockResolvedValueOnce({ avg: 120 }).mockResolvedValueOnce({ avg: 130 });

    await cachedReport(1, 'daily', compute);
    await invalidateUserReports(1);
    expect(await cachedReport(1, 'daily', compute)).toEqual({ value: { avg: 130 }, cache: 'MISS' });
  });

  it('never shares cached reports between users', async () => {
    setCacheClient(fakeRedis());
    await cachedReport(1, 'daily', async () => ({ owner: 1 }));
    expect((await cachedReport(2, 'daily', async () => ({ owner: 2 }))).value).toEqual({ owner: 2 });
  });

  it('still works when Redis fails', async () => {
    setCacheClient({ get: async () => { throw new Error('down'); }, set: async () => {}, incr: async () => {} });
    expect(await cachedReport(1, 'daily', async () => ({ avg: 99 }))).toEqual({ value: { avg: 99 }, cache: 'ERROR' });
  });

  it('is skipped when Redis is not configured', async () => {
    expect((await cachedReport(1, 'daily', async () => ({ avg: 1 }))).cache).toBe('OFF');
  });

  it('is cleared when a reading is added (end to end)', async () => {
    setCacheClient(fakeRedis());
    const { auth } = await newUser();
    const url = '/api/reports/daily?date=2026-10-15';

    expect((await request(app).get(url).set('Authorization', auth)).headers['x-cache']).toBe('MISS');
    expect((await request(app).get(url).set('Authorization', auth)).headers['x-cache']).toBe('HIT');

    await request(app).post('/api/readings').set('Authorization', auth)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 140 });

    const after = await request(app).get(url).set('Authorization', auth);
    expect(after.headers['x-cache']).toBe('MISS');
    expect(after.body.stats.count).toBe(1);
  });
});
