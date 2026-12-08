/**
 * Local-time date helpers (never uses UTC ISO slicing so timezone shifts never drift dates).
 */

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return new Date();
  }
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function getDaysInMonth(year: number, month1To12: number): number {
  return new Date(year, month1To12, 0).getDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Clamps a desired day-of-month (or -1 for "last day") to the valid days of the given year & month.
 */
export function resolveMonthlyDay(year: number, month1To12: number, monthlyDay: number): number {
  const maxDay = getDaysInMonth(year, month1To12);
  if (monthlyDay === -1 || monthlyDay > maxDay) {
    return maxDay;
  }
  return Math.max(1, monthlyDay);
}

/**
 * Resolves a yearly month/day (handling Feb 29 on non-leap years gracefully).
 */
export function resolveYearlyDay(year: number, month1To12: number, day: number): number {
  const maxDay = getDaysInMonth(year, month1To12);
  return Math.min(Math.max(1, day), maxDay);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), 0, 0);
  next.setDate(next.getDate() + days);
  return next;
}

export function diffCalendarDays(dateKeyA: string, dateKeyB: string): number {
  const a = parseLocalDateKey(dateKeyA);
  const b = parseLocalDateKey(dateKeyB);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(addDays(new Date(), 1));
  if (dateKey === todayKey) return 'Today';
  if (dateKey === tomorrowKey) return 'Tomorrow';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * 1 = Sunday ... 7 = Saturday (matches Expo Notification Weekday)
 */
export const WEEKDAYS = [
  { value: 1, short: 'Sun', label: 'Sunday' },
  { value: 2, short: 'Mon', label: 'Monday' },
  { value: 3, short: 'Tue', label: 'Tuesday' },
  { value: 4, short: 'Wed', label: 'Wednesday' },
  { value: 5, short: 'Thu', label: 'Thursday' },
  { value: 6, short: 'Fri', label: 'Friday' },
  { value: 7, short: 'Sat', label: 'Saturday' },
];

export function getExpoWeekday(date: Date): number {
  return date.getDay() + 1; // JS 0=Sun -> 1=Sun ... 7=Sat
}

