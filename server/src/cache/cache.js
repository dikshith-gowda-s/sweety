import { redis } from './redis.js';

const TTL_SECONDS = 600; // 10 minutes
let client = redis;

/** Lets tests swap in a fake Redis. */
export const setCacheClient = (c) => { client = c; };

const versionKey = (userId) => `sweety:reports:ver:${userId}`;

/**
 * Returns a cached report, or computes and caches it.
 * Keys include a per-user version number, so bumping the version invalidates
 * all of that user's reports at once (no slow key scans). Old entries expire by TTL.
 * If Redis fails, the report is simply computed: the cache is never required.
 */
export async function cachedReport(userId, name, compute) {
  if (!client) return { value: await compute(), cache: 'OFF' };

  let key;
  try {
    const version = (await client.get(versionKey(userId))) ?? '0';
    key = `sweety:reports:${userId}:v${version}:${name}`;
    const hit = await client.get(key);
    if (hit) return { value: JSON.parse(hit), cache: 'HIT' };
  } catch {
    return { value: await compute(), cache: 'ERROR' };
  }

  const value = await compute();
  try {
    await client.set(key, JSON.stringify(value), 'EX', TTL_SECONDS);
  } catch {
    /* caching is best-effort */
  }
  return { value, cache: 'MISS' };
}

/** Call after any change to a user's readings. */
export async function invalidateUserReports(userId) {
  if (!client) return;
  try {
    await client.incr(versionKey(userId));
  } catch {
    /* if Redis is down, stale entries still expire within the TTL */
  }
}
