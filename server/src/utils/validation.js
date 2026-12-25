import { badRequest } from './httpError.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

export function validateSignup(body = {}) {
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) throw badRequest('Please enter your name.', 'name');
  if (name.length > 100) throw badRequest('Name must be 100 characters or less.', 'name');
  if (!EMAIL.test(email)) throw badRequest('Please enter a valid email address.', 'email');
  if (password.length < 8) throw badRequest('Password must be at least 8 characters.', 'password');
  if (password.length > 72) throw badRequest('Password must be 72 characters or less.', 'password'); // bcrypt limit
  return { name, email, password };
}

export function validateLogin(body = {}) {
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) throw badRequest('Please enter your email and password.');
  return { email, password };
}
