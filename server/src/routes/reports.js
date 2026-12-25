import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { isValidDateString, todayIn } from '../utils/dates.js';
import { badRequest, HttpError } from '../utils/httpError.js';
import { MESSAGES } from '../utils/readingValidation.js';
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

// GET /api/reports?date=2026-10-15 -> all three reports at once
router.get('/', async (req, res) => {
  res.json(await buildAllReports(req.user.id, parseDate(req.query.date)));
});

// GET /api/reports/trend?date=2026-10-15&days=30 -> daily averages for the chart
router.get('/trend', async (req, res) => {
  const days = TREND_DAYS.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  res.json(await buildTrend(req.user.id, parseDate(req.query.date), days));
});

// GET /api/reports/daily | /month-to-date | /monthly ?date=2026-10-15
router.get('/:type', async (req, res) => {
  if (!Object.hasOwn(URL_TYPES, req.params.type)) throw new HttpError(404, 'Report not found.');
  res.json(await buildReport(req.user.id, URL_TYPES[req.params.type], parseDate(req.query.date)));
});

export default router;
