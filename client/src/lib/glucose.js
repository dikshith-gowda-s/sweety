// General guidance targets (ADA): fasting 70-130, after meals under 180 mg/dl. Not medical advice.
export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', icon: '🌅', target: { min: 70, max: 130 } },
  { key: 'after_breakfast', label: 'After breakfast', icon: '🍳', target: { min: 70, max: 180 } },
  { key: 'after_lunch', label: 'After lunch', icon: '🍛', target: { min: 70, max: 180 } },
  { key: 'after_dinner', label: 'After dinner', icon: '🌙', target: { min: 70, max: 180 } },
];

export const slotByKey = (key) => SLOTS.find((s) => s.key === key);

export function statusFor(slotKey, value) {
  const { min, max } = slotByKey(slotKey)?.target ?? { min: 70, max: 180 };
  if (value < min) return 'low';
  if (value > max) return 'high';
  return 'ok';
}

// Every status has an icon and a word, so it never depends on colour alone.
export const STATUS = {
  low: { label: 'Low', icon: '↓' },
  ok: { label: 'In range', icon: '✓' },
  high: { label: 'High', icon: '↑' },
};
