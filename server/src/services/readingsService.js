import { query } from '../db/pool.js';
import { HttpError } from '../utils/httpError.js';
import { slotLabel } from '../constants/slots.js';
import { MESSAGES, validateReading } from '../utils/readingValidation.js';
import { invalidateUserReports } from '../cache/cache.js';

// Sort a day's readings in real-life order: morning first, dinner last.
export const SLOT_ORDER =
  "array_position(ARRAY['morning_fasting','after_breakfast','after_lunch','after_dinner']::text[], slot::text)";

const notFound = () => new HttpError(404, 'Reading not found.');

export const toReading = (row) => ({
  id: row.id,
  date: row.reading_date,
  slot: row.slot,
  slotLabel: slotLabel(row.slot),
  value: row.value,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Checks the per-day rules. excludeId skips the reading being edited. */
async function checkDayRules(userId, { date, slot }, excludeId = null) {
  const { rows } = await query(
    'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)',
    [userId, date, excludeId],
  );
  if (rows.length >= 4) throw new HttpError(409, MESSAGES.maxPerDay, 'date');
  if (rows.some((r) => r.slot === slot)) throw new HttpError(409, MESSAGES.duplicateSlot(slot), 'slot');
}

// If two requests arrive at the same moment, the database UNIQUE rule still blocks the duplicate.
function rethrowDuplicate(err, slot) {
  if (err.code === '23505') throw new HttpError(409, MESSAGES.duplicateSlot(slot), 'slot');
  throw err;
}

async function getRow(userId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw notFound();
  // Filtering by user_id means other users' readings look exactly like missing ones.
  const { rows } = await query('SELECT * FROM readings WHERE id = $1 AND user_id = $2', [id, userId]);
  if (!rows[0]) throw notFound();
  return rows[0];
}

export async function getReading(userId, id) {
  return toReading(await getRow(userId, id));
}

export async function listReadings(userId, { page, limit, date }) {
  const params = [userId];
  let where = 'user_id = $1';
  if (date) {
    params.push(date);
    where += ` AND reading_date = $${params.length}`;
  }
  const total = Number((await query(`SELECT COUNT(*) FROM readings WHERE ${where}`, params)).rows[0].count);
  const { rows } = await query(
    `SELECT * FROM readings WHERE ${where} ORDER BY reading_date DESC, ${SLOT_ORDER}
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit],
  );
  return {
    data: rows.map(toReading),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function createReading(userId, input) {
  await checkDayRules(userId, input);
  try {
    const { rows } = await query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) RETURNING *',
      [userId, input.date, input.slot, input.value],
    );
    await invalidateUserReports(userId);
    return toReading(rows[0]);
  } catch (err) {
    return rethrowDuplicate(err, input.slot);
  }
}

export async function updateReading(userId, id, body = {}) {
  const existing = await getRow(userId, id);
  // Fields not sent keep their current values, then everything is validated again.
  const input = validateReading({ date: existing.reading_date, slot: existing.slot, value: existing.value, ...body });
  await checkDayRules(userId, input, existing.id);
  try {
    const { rows } = await query(
      `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5 RETURNING *`,
      [input.date, input.slot, input.value, existing.id, userId],
    );
    await invalidateUserReports(userId);
    return toReading(rows[0]);
  } catch (err) {
    return rethrowDuplicate(err, input.slot);
  }
}

export async function deleteReading(userId, id) {
  const existing = await getRow(userId, id);
  await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [existing.id, userId]);
  await invalidateUserReports(userId);
}
