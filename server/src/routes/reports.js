import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { isValidDateString, todayIn } from '../utils/dates.js';
import { badRequest, HttpError } from '../utils/httpError.js';
import { MESSAGES } from '../utils/readingValidation.js';
import { cachedReport } from '../cache/cache.js';
import { buildAllReports, buildReport, buildTrend, TREND_DAYS } from '../services/reportsService.js';

const router = Router();
router.use(requireAuth);

const URL_TYPES = { daily: 'daily', 'month-to-date': 'monthToDate', monthly: 'monthly' };

/** ?date= is optional and defaults to today. */
function parseDate(raw) {
  const today = todayIn(config.timezone);
  if (raw === undefined || raw === '') return today;
  if (!isValidDateString(raw)) throw badRequest('Please choose a valid date.', 'date');
  if (raw > today) throw badRequest(MESSAGES.futureDate, 'date');
  return raw;
}

/** Sends a report through the Redis cache, with an X-Cache header (HIT / MISS / OFF). */
async function sendCached(res, userId, name, compute) {
  const { value, cache } = await cachedReport(userId, name, compute);
  res.set('X-Cache', cache).json(value);
}

// GET /api/reports?date=2026-10-15 -> all three reports at once
router.get('/', async (req, res) => {
  const date = parseDate(req.query.date);
  await sendCached(res, req.user.id, `all:${date}`, () => buildAllReports(req.user.id, date));
});

// GET /api/reports/trend?date=2026-10-15&days=30 -> daily averages for the chart
router.get('/trend', async (req, res) => {
  const date = parseDate(req.query.date);
  const days = TREND_DAYS.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  await sendCached(res, req.user.id, `trend:${date}:${days}`, () => buildTrend(req.user.id, date, days));
});

// GET /api/reports/daily | /month-to-date | /monthly ?date=2026-10-15
router.get('/:type', async (req, res) => {
  if (!Object.hasOwn(URL_TYPES, req.params.type)) throw new HttpError(404, 'Report not found.');
  const date = parseDate(req.query.date);
  const type = URL_TYPES[req.params.type];
  await sendCached(res, req.user.id, `${type}:${date}`, () => buildReport(req.user.id, type, date));
});

export default router;
