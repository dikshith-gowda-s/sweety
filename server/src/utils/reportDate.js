import { config } from '../config.js';
import { isValidDateString, todayIn } from './dates.js';
import { badRequest } from './httpError.js';
import { MESSAGES } from './readingValidation.js';

/** ?date= for reports: optional (defaults to today), must be real and not in the future. */
export function parseReportDate(raw) {
  const today = todayIn(config.timezone);
  if (raw === undefined || raw === '') return today;
  if (!isValidDateString(raw)) throw badRequest('Please choose a valid date.', 'date');
  if (raw > today) throw badRequest(MESSAGES.futureDate, 'date');
  return raw;
}
