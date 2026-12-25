import bcrypt from 'bcryptjs';
import { pool } from './pool.js';
import { config } from '../config.js';
import { addDays, todayIn } from '../utils/dates.js';

if (process.env.NODE_ENV === 'production' && process.env.ALLOW_SEED !== 'true') {
  console.error('Refusing to seed in production. Set ALLOW_SEED=true if you really mean it.');
  process.exit(1);
}

const DEMO_USER = { name: 'Asha Demo', email: 'demo@sweety.app', password: 'Demo@12345' };
const DEMO_DOCTOR = { name: 'Dr. Meera Rao', email: 'doctor@sweety.app', password: 'Doctor@12345' };
const DAYS = 60; // covers this month and the whole previous month

// Typical ranges per slot (mg/dl), so the demo data looks realistic.
const RANGES = {
  morning_fasting: [82, 145],
  after_breakfast: [115, 205],
  after_lunch: [120, 215],
  after_dinner: [110, 200],
};

/** Small seeded random generator (mulberry32): the same demo data on every run. */
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildReadings(today) {
  const rand = seededRandom(42);
  const rows = [];
  for (let i = 0; i < DAYS; i += 1) {
    const date = addDays(today, -i);
    for (const [slot, [min, max]] of Object.entries(RANGES)) {
      if (i === 0 && (slot === 'after_lunch' || slot === 'after_dinner')) continue; // leave today half-done
      if (i > 0 && rand() < 0.12) continue; // people sometimes forget a reading
      let value = Math.round(min + rand() * (max - min));
      if (rand() < 0.03) value = 62 + Math.round(rand() * 6); // an occasional low
      rows.push({ date, slot, value });
    }
  }
  return rows;
}

async function createUser(client, { name, email, password }, role) {
  await client.query('DELETE FROM users WHERE email = $1', [email]); // their data goes too (ON DELETE CASCADE)
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await client.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [name, email, passwordHash, role],
  );
  return rows[0];
}

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const patient = await createUser(client, DEMO_USER, 'patient');
  const doctor = await createUser(client, DEMO_DOCTOR, 'doctor');

  const readings = buildReadings(todayIn(config.timezone));
  await client.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     SELECT $1, t.d::date, t.s, t.v FROM unnest($2::text[], $3::text[], $4::int[]) AS t(d, s, v)`,
    [patient.id, readings.map((r) => r.date), readings.map((r) => r.slot), readings.map((r) => r.value)],
  );
  await client.query('INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)', [doctor.id, patient.id]);

  await client.query('COMMIT');
  console.log(`✅ Seeded ${readings.length} readings for ${DEMO_USER.email} (password: ${DEMO_USER.password})`);
  console.log(`✅ Seeded doctor ${DEMO_DOCTOR.email} (password: ${DEMO_DOCTOR.password}), linked to ${DEMO_USER.name}`);
} catch (err) {
  await client.query('ROLLBACK');
  console.error('❌ Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
