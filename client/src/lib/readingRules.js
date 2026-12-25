// The same messages as the server, so errors appear instantly. The server still checks everything.
export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: 'Value must be between 40 and 600 mg/dl.',
  futureDate: 'Date cannot be in the future.',
  slotRequired: 'Please choose a time slot.',
  dateRequired: 'Please choose a valid date.',
};

export function validateReadingForm({ date, slot, value }, today) {
  const errors = {};
  if (!date) errors.date = MESSAGES.dateRequired;
  else if (date > today) errors.date = MESSAGES.futureDate;
  if (!slot) errors.slot = MESSAGES.slotRequired;
  const v = String(value ?? '').trim();
  if (!v) errors.value = MESSAGES.valueRequired;
  else if (!/^\d+$/.test(v) || Number(v) < 40 || Number(v) > 600) errors.value = MESSAGES.valueRange;
  return errors;
}
