import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { query } from '../db/pool.js';
import { config } from '../config.js';
import { todayIn } from '../utils/dates.js';
import { HttpError } from '../utils/httpError.js';
import { parseReportDate } from '../utils/reportDate.js';
import { buildAllReports, buildTrend } from '../services/reportsService.js';
import { buildInsights } from '../services/insightsService.js';
import { parseTrendDays, sendCached } from './reports.js';

const router = Router();
router.use(requireAuth, requireRole('doctor'));

const notFound = () => new HttpError(404, 'Patient not found.');

/** Doctors only see patients who shared with them. Anyone else looks like "not found". */
async function assignedPatient(doctorId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw notFound();
  const { rows } = await query(
    `SELECT u.id, u.name FROM doctor_patients dp JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND dp.patient_id = $2`,
    [doctorId, id],
  );
  if (!rows[0]) throw notFound();
  return rows[0];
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
  const patient = await assignedPatient(req.user.id, req.params.id);
  const date = parseReportDate(req.query.date);
  await sendCached(res, patient.id, `all:${date}`, () => buildAllReports(patient.id, date));
});

// GET /api/doctor/patients/:id/reports/trend?date=&days=
router.get('/patients/:id/reports/trend', async (req, res) => {
  const patient = await assignedPatient(req.user.id, req.params.id);
  const date = parseReportDate(req.query.date);
  const days = parseTrendDays(req.query.days);
  await sendCached(res, patient.id, `trend:${date}:${days}`, () => buildTrend(patient.id, date, days));
});

// GET /api/doctor/patients/:id/reports/insights?date= (worded about the patient: "Asha has...")
router.get('/patients/:id/reports/insights', async (req, res) => {
  const patient = await assignedPatient(req.user.id, req.params.id);
  const date = parseReportDate(req.query.date);
  await sendCached(res, patient.id, `insights:${date}:doctor`, () => buildInsights(patient.id, date, { name: patient.name }));
});

export default router;
