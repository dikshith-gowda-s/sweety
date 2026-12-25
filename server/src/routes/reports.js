import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';
import { parseReportDate } from '../utils/reportDate.js';
import { cachedReport } from '../cache/cache.js';
import { buildAllReports, buildReport, buildTrend, TREND_DAYS } from '../services/reportsService.js';
import { buildInsights } from '../services/insightsService.js';

const router = Router();
router.use(requireAuth, requireRole('patient'));

const URL_TYPES = { daily: 'daily', 'month-to-date': 'monthToDate', monthly: 'monthly' };

/** Sends a report through the Redis cache, with an X-Cache header (HIT / MISS / OFF). */
export async function sendCached(res, userId, name, compute) {
  const { value, cache } = await cachedReport(userId, name, compute);
  res.set('X-Cache', cache).json(value);
}

export const parseTrendDays = (raw) => (TREND_DAYS.includes(Number(raw)) ? Number(raw) : 30);

// GET /api/reports?date=2026-10-15 -> all three reports at once
router.get('/', async (req, res) => {
  const date = parseReportDate(req.query.date);
  await sendCached(res, req.user.id, `all:${date}`, () => buildAllReports(req.user.id, date));
});

// GET /api/reports/trend?date=2026-10-15&days=30 -> daily averages for the chart
router.get('/trend', async (req, res) => {
  const date = parseReportDate(req.query.date);
  const days = parseTrendDays(req.query.days);
  await sendCached(res, req.user.id, `trend:${date}:${days}`, () => buildTrend(req.user.id, date, days));
});

// GET /api/reports/insights?date= -> month calendar, time in range and plain-language insights
router.get('/insights', async (req, res) => {
  const date = parseReportDate(req.query.date);
  await sendCached(res, req.user.id, `insights:${date}`, () => buildInsights(req.user.id, date));
});

// GET /api/reports/daily | /month-to-date | /monthly ?date=2026-10-15
router.get('/:type', async (req, res) => {
  if (!Object.hasOwn(URL_TYPES, req.params.type)) throw new HttpError(404, 'Report not found.');
  const date = parseReportDate(req.query.date);
  const type = URL_TYPES[req.params.type];
  await sendCached(res, req.user.id, `${type}:${date}`, () => buildReport(req.user.id, type, date));
});

export default router;
