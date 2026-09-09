/**
 * Safe numeric, population, and date formatters for defensive rendering across CiviNova.
 * Prevents runtime TypeError (e.g. Cannot read properties of undefined reading 'toLocaleString')
 * when database records or API responses have undefined, null, or unexpected values.
 */

/**
 * Safely parse a value as a finite number, returning a sensible fallback if invalid.
 */
export function safeNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !isNaN(val) && isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = Number(val);
    if (!isNaN(parsed) && isFinite(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Safely formats any numeric value with localized commas.
 * Never throws TypeError on null/undefined.
 */
export function formatNumber(val: unknown, fallback = '0'): string {
  if (val === null || val === undefined) return fallback;
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num) || !isFinite(num)) return fallback;
  try {
    return num.toLocaleString();
  } catch {
    return String(num);
  }
}

/**
 * Safely formats population numbers with sensible civic fallback.
 */
export function formatPopulation(val: unknown, fallback = '150'): string {
  if (val === null || val === undefined) return fallback;
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num) || !isFinite(num) || num <= 0) return fallback;
  try {
    return num.toLocaleString();
  } catch {
    return String(num);
  }
}

/**
 * Safely formats supporter counts (defaults to 1 if missing/invalid).
 */
export function formatSupporters(val: unknown, fallback = '1'): string {
  const num = safeNumber(val, 1);
  try {
    return num.toLocaleString();
  } catch {
    return String(num);
  }
}

/**
 * Safely formats dates. Never throws on invalid date strings.
 */
export function formatDate(val: unknown, fallback = 'Recently'): string {
  if (!val) return fallback;
  try {
    const d = new Date(val as string | number | Date);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return fallback;
  }
}
