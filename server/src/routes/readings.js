import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateReading } from '../utils/readingValidation.js';
import { isValidDateString } from '../utils/dates.js';
import { badRequest } from '../utils/httpError.js';
import {
  createReading, deleteReading, getReading, listReadings, updateReading,
} from '../services/readingsService.js';

const router = Router();
router.use(requireAuth, requireRole('patient'));

// GET /api/readings?page=1&limit=20&date=2026-12-25 (date is optional)
router.get('/', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const { date } = req.query;
  if (date !== undefined && !isValidDateString(date)) throw badRequest('Please choose a valid date.', 'date');
  res.json(await listReadings(req.user.id, { page, limit, date }));
});

router.get('/:id', async (req, res) => {
  res.json({ reading: await getReading(req.user.id, req.params.id) });
});

router.post('/', async (req, res) => {
  res.status(201).json({ reading: await createReading(req.user.id, validateReading(req.body)) });
});

router.put('/:id', async (req, res) => {
  res.json({ reading: await updateReading(req.user.id, req.params.id, req.body) });
});

router.delete('/:id', async (req, res) => {
  await deleteReading(req.user.id, req.params.id);
  res.status(204).end();
});

export default router;
