import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { pool } from '../src/db/pool.js';

beforeAll(async () => {
  const sql = await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
});

beforeEach(async () => {
  await pool.query('TRUNCATE readings, doctor_patients, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});
