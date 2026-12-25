import { query } from '../db/pool.js';
import { SLOTS } from '../constants/slots.js';

/**
 * Finds every patient with fewer than 4 readings on `date` and writes one reminder log per user.
 * Safe to run twice for the same date (e.g. when a job is retried): UNIQUE(user_id, reminder_date).
 */
export async function runDailyReminder(date) {
  const { rows } = await query(
    `SELECT u.id, u.name,
            COALESCE(array_agg(r.slot::text) FILTER (WHERE r.slot IS NOT NULL), '{}') AS slots
     FROM users u
     LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id
     HAVING COUNT(r.id) < 4
     ORDER BY u.id`,
    [date],
  );

  let created = 0;
  for (const user of rows) {
    const missing = SLOTS.filter((s) => !user.slots.includes(s.key)).map((s) => s.label);
    const result = await query(
      `INSERT INTO reminder_logs (user_id, reminder_date, readings_count, missing_slots)
       VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, reminder_date) DO NOTHING`,
      [user.id, date, user.slots.length, missing],
    );
    if (result.rowCount > 0) {
      created += 1;
      if (process.env.NODE_ENV !== 'test') {
        console.log(`🔔 Reminder for ${user.name}: ${user.slots.length} of 4 readings on ${date} (missing: ${missing.join(', ')})`);
      }
    }
  }
  return { date, usersReminded: rows.length, created };
}
