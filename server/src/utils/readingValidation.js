import { badRequest } from './httpError.js';
import { SLOT_KEYS, slotLabel } from '../constants/slots.js';
import { isValidDateString, todayIn } from './dates.js';
import { config } from '../config.js';

const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

// The exact messages required by the assignment.
export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: 'Value must be between 40 and 600 mg/dl.',
  duplicateSlot: (slot) => `You already have ${article(slotLabel(slot))} ${slotLabel(slot)} reading for this date.`,
  maxPerDay: 'You can add only 4 readings per day.',
  futureDate: 'Date cannot be in the future.',
};

function parseValue(raw) {
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    throw badRequest(MESSAGES.valueRequired, 'value');
  }
  let n = NaN;
  if (typeof raw === 'number') n = raw;
  else if (typeof raw === 'string' && /^-?\d+(\.\d+)?$/.test(raw.trim())) n = Number(raw);
  // Whole numbers only: 120 is fine, 120.5 or "abc" are not.
  if (!Number.isInteger(n) || n < 40 || n > 600) throw badRequest(MESSAGES.valueRange, 'value');
  return n;
}

export function validateReading(body = {}) {
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  if (!isValidDateString(date)) throw badRequest('Please choose a valid date.', 'date');
  if (date > todayIn(config.timezone)) throw badRequest(MESSAGES.futureDate, 'date');
  if (!SLOT_KEYS.includes(body.slot)) throw badRequest('Please choose a time slot.', 'slot');
  return { date, slot: body.slot, value: parseValue(body.value) };
}
