export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const SLOT_KEYS = SLOTS.map((s) => s.key);

export const slotLabel = (key) => SLOTS.find((s) => s.key === key)?.label ?? key;

// General guidance targets (mg/dl), not medical advice.
export const TARGETS = {
  morning_fasting: { min: 70, max: 130 },
  after_breakfast: { min: 70, max: 180 },
  after_lunch: { min: 70, max: 180 },
  after_dinner: { min: 70, max: 180 },
};

export function statusOf(slot, value) {
  const { min, max } = TARGETS[slot] ?? { min: 70, max: 180 };
  if (value < min) return 'low';
  if (value > max) return 'high';
  return 'ok';
}
