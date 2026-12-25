import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { todayIn } from './utils/dates.js';
import { runDailyReminder } from './jobs/reminders.js';

// Runs as its own process, so the reminder fires once even if the API runs on many servers.
if (!config.redisUrl) {
  console.error('REDIS_URL is required for the reminder worker.');
  process.exit(1);
}

const QUEUE = 'reminders';
const connection = new IORedis(config.redisUrl, { maxRetriesPerRequest: null }); // BullMQ needs this
const queue = new Queue(QUEUE, { connection });

const jobOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: 100,
  removeOnFail: 500,
};

// Every day at 21:00 India time (upsert = safe to call on every start, never creates duplicates).
await queue.upsertJobScheduler(
  'daily-reminder',
  { pattern: '0 21 * * *', tz: config.timezone },
  { name: 'daily-reminder', opts: jobOptions },
);

const worker = new Worker(
  QUEUE,
  async (job) => runDailyReminder(job.data?.date ?? todayIn(config.timezone)),
  { connection },
);

worker.on('completed', (job, r) => {
  console.log(`✅ ${job.name}: ${r.usersReminded} patient(s) had fewer than 4 readings on ${r.date} (${r.created} new log entries)`);
});
worker.on('failed', (job, err) => console.error(`❌ ${job?.name} failed (attempt ${job?.attemptsMade}): ${err.message}`));

console.log(`⏰ Reminder worker running. Daily check at 21:00 (${config.timezone}).`);

// `npm run worker -- --now` also runs one check immediately (handy for demos).
if (process.argv.includes('--now')) {
  await queue.add('reminder-now', {}, jobOptions);
  console.log('▶️  Queued a reminder check right now');
}

async function shutdown() {
  await worker.close();
  await queue.close();
  await connection.quit();
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
