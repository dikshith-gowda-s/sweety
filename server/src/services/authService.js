import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/pool.js';
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

const SALT_ROUNDS = 10;

export const publicUser = (row) => ({ id: row.id, name: row.name, email: row.email, role: row.role });

export function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role, name: user.name }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export async function signup({ name, email, password }, role = 'patient') {
  const existing = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) throw new HttpError(409, 'An account with this email already exists.', 'email');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [name, email, passwordHash, role],
  );
  return { token: signToken(rows[0]), user: publicUser(rows[0]) };
}

export async function login({ email, password }) {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  // Same message for unknown email and wrong password, so attackers can't tell which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  return { token: signToken(user), user: publicUser(user) };
}

export async function getUser(id) {
  const { rows } = await query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(401, 'Please log in again.');
  return publicUser(rows[0]);
}
