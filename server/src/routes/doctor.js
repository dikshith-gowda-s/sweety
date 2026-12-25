import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { query } from '../db/pool.js';
import { config } from '../config.js';
import { todayIn } from '../utils/dates.js';
import { HttpError } from '../utils/httpError.js';
import { parseReportDate } from '../utils/reportDate.js';
import { buildAllReports, buildTrend } from '../services/reportsService.js';
import { parseTrendDays, sendCached } from './reports.js';

const router = Router();
router.use(requireAuth, requireRole('doctor'));

const notFound = () => new HttpError(404, 'Patient not found.');

/** Doctors only see patients who shared with them. Anyone else looks like "not found". */
async function assignedPatientId(doctorId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw notFound();
  const { rowCount } = await query('SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [doctorId, id]);
  if (rowCount === 0) throw notFound();
  return id;
}

// GET /api/doctor/patients
router.get('/patients', async (req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email,
            (SELECT COUNT(*)::int FROM readings r WHERE r.user_id = u.id AND r.reading_date = $2) AS today_count,
            (SELECT MAX(r.reading_date) FROM readings r WHERE r.user_id = u.id) AS last_reading_date
     FROM doctor_patients dp JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1
     ORDER BY u.name`,
    [req.user.id, todayIn(config.timezone)],
  );
  res.json({
    patients: rows.map((r) => ({
      id: r.id, name: r.name, email: r.email, todayCount: r.today_count, lastReadingDate: r.last_reading_date,
    })),
  });
});

// GET /api/doctor/patients/:id/reports?date=
router.get('/patients/:id/reports', async (req, res) => {
  const patientId = await assignedPatientId(req.user.id, req.params.id);
  const date = parseReportDate(req.query.date);
  await sendCached(res, patientId, `all:${date}`, () => buildAllReports(patientId, date));
});

// GET /api/doctor/patients/:id/reports/trend?date=&days=
router.get('/patients/:id/reports/trend', async (req, res) => {
  const patientId = await assignedPatientId(req.user.id, req.params.id);
  const date = parseReportDate(req.query.date);
  const days = parseTrendDays(req.query.days);
  await sendCached(res, patientId, `trend:${date}:${days}`, () => buildTrend(patientId, date, days));
});

export default router;
