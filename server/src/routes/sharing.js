import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { query } from '../db/pool.js';
import { badRequest, HttpError } from '../utils/httpError.js';

// A patient chooses which doctors may view their reports, and can stop sharing at any time.
const router = Router();
router.use(requireAuth, requireRole('patient'));

// GET /api/sharing -> doctors who can see my reports
router.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email FROM doctor_patients dp JOIN users u ON u.id = dp.doctor_id
     WHERE dp.patient_id = $1 ORDER BY u.name`,
    [req.user.id],
  );
  res.json({ doctors: rows });
});

// POST /api/sharing { email } -> share my reports with this doctor
router.post('/', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email) throw badRequest("Please enter your doctor's email.", 'email');
  const { rows } = await query("SELECT id, name, email FROM users WHERE email = $1 AND role = 'doctor'", [email]);
  if (!rows[0]) throw new HttpError(404, 'No doctor account found with this email.', 'email');
  await query(
    'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [rows[0].id, req.user.id],
  );
  res.status(201).json({ doctor: rows[0] });
});

// DELETE /api/sharing/:doctorId -> stop sharing
router.delete('/:doctorId', async (req, res) => {
  const doctorId = Number(req.params.doctorId);
  if (Number.isInteger(doctorId) && doctorId > 0 && doctorId <= 2147483647) {
    await query('DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [doctorId, req.user.id]);
  }
  res.status(204).end();
});

export default router;
