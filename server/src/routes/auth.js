import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validateLogin, validateSignup } from '../utils/validation.js';
import { getUser, login, signup } from '../services/authService.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Slows down password guessing: 20 attempts per 15 minutes per IP (off in tests).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skip: () => process.env.NODE_ENV === 'test',
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

router.post('/signup', authLimiter, async (req, res) => {
  res.status(201).json(await signup(validateSignup(req.body)));
});

router.post('/login', authLimiter, async (req, res) => {
  res.json(await login(validateLogin(req.body)));
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await getUser(req.user.id) });
});

export default router;
