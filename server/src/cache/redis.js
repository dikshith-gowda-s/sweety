import Redis from 'ioredis';
import { config } from '../config.js';

let client = null;

if (config.redisUrl) {
  // Fail fast instead of queueing commands while Redis is down, so requests never hang.
  client = new Redis(config.redisUrl, { maxRetriesPerRequest: 1, enableOfflineQueue: false });
  let warned = false;
  client.on('error', (err) => {
    if (!warned) console.warn(`⚠️  Redis unavailable (${err.message}). Reports will be computed without the cache.`);
    warned = true;
  });
  client.on('ready', () => {
    warned = false;
    console.log('🧠 Redis cache connected');
  });
}

export const redis = client;
