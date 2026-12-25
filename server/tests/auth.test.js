import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { query } from '../src/db/pool.js';

describe('Sign up and log in', () => {
  it('signs up a user and never returns the password', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Asha', email: 'Asha@Test.com', password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toEqual({ id: 1, name: 'Asha', email: 'asha@test.com', role: 'patient' });
    expect(JSON.stringify(res.body)).not.toContain('Password123');
  });

  it('stores a bcrypt hash, not the plain password', async () => {
    await newUser({ email: 'hash@test.com' });
    const { rows } = await query('SELECT password_hash FROM users WHERE email = $1', ['hash@test.com']);
    expect(rows[0].password_hash).not.toBe('Password123');
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('rejects a duplicate email', async () => {
    await newUser({ email: 'same@test.com' });
    const res = await request(app).post('/api/auth/signup').send({ name: 'B', email: 'same@test.com', password: 'Password123' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An account with this email already exists.');
  });

  it.each([
    [{ name: '', email: 'a@test.com', password: 'Password123' }, 'Please enter your name.'],
    [{ name: 'A', email: 'not-an-email', password: 'Password123' }, 'Please enter a valid email address.'],
    [{ name: 'A', email: 'a@test.com', password: 'short' }, 'Password must be at least 8 characters.'],
  ])('validates sign-up input (%j)', async (body, message) => {
    const res = await request(app).post('/api/auth/signup').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('logs in with the right password and rejects a wrong one', async () => {
    await newUser({ email: 'login@test.com' });

    const ok = await request(app).post('/api/auth/login').send({ email: 'login@test.com', password: 'Password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const wrong = await request(app).post('/api/auth/login').send({ email: 'login@test.com', password: 'WrongPass1' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe('Incorrect email or password.');
  });

  it('protects /me: no token means 401, a valid token returns the user', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const { auth } = await newUser({ name: 'Me' });
    const res = await request(app).get('/api/auth/me').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Me');
  });
});
