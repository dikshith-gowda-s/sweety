import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/** Signs up a fresh user and returns { token, user, auth } where auth is the Authorization header. */
export async function newUser(overrides = {}) {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}@test.com`, password: 'Password123', ...overrides };
  const res = await request(app).post('/api/auth/signup').send(body);
  return { ...res.body, auth: `Bearer ${res.body.token}` };
}
