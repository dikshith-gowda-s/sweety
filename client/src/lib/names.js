const TITLES = /^(dr|mr|mrs|ms|prof)\.?$/i;

/** "Dikshith Gowda S" -> "Dikshith", "Dr. Meera Rao" -> "Dr. Meera". */
export function shortName(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length > 1 && TITLES.test(parts[0])) return `${parts[0]} ${parts[1]}`;
  return parts[0] ?? '';
}
