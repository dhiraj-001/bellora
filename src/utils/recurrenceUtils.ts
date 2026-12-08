import { Reminder, TimeFormat } from '../types/reminder';
import {
  addDays,
  diffCalendarDays,
  getExpoWeekday,
  MONTH_NAMES,
  parseLocalDateKey,
  resolveMonthlyDay,
  resolveYearlyDay,
  toLocalDateKey,
  WEEKDAYS,
} from './dateUtils';
import { combineDateAndTime, formatTime, sortTimesAscending } from './timeUtils';

/**
 * Checks whether a reminder is scheduled to occur on a specific local date ("YYYY-MM-DD").
 */
export function doesReminderOccurOnDate(reminder: Reminder, dateKey: string): boolean {
  if (dateKey < reminder.startDate) return false;
  if (reminder.endDate && dateKey > reminder.endDate) return false;

  const targetDate = parseLocalDateKey(dateKey);

  switch (reminder.repeatType) {
    case 'once':
      return dateKey === reminder.startDate;

    case 'daily':
      return true;

    case 'weekly': {
      const weekday = getExpoWeekday(targetDate);
      return reminder.weekdays.includes(weekday);
    }

    case 'monthly': {
      const desired = reminder.monthlyDay ?? parseLocalDateKey(reminder.startDate).getDate();
      const resolved = resolveMonthlyDay(
        targetDate.getFullYear(),
        targetDate.getMonth() + 1,
        desired
      );
      return targetDate.getDate() === resolved;
    }

    case 'yearly': {
      const start = parseLocalDateKey(reminder.startDate);
      const targetMonth = reminder.yearlyMonth ?? start.getMonth() + 1;
      const targetDay = reminder.yearlyDay ?? start.getDate();
      if (targetDate.getMonth() + 1 !== targetMonth) return false;
      const resolved = resolveYearlyDay(targetDate.getFullYear(), targetMonth, targetDay);
      return targetDate.getDate() === resolved;
    }

    case 'every_n_days': {
      const interval = Math.max(1, reminder.intervalDays ?? 2);
      const diff = diffCalendarDays(reminder.startDate, dateKey);
      return diff >= 0 && diff % interval === 0;
    }

    default:
      return false;
  }
}

/**
 * Computes the next upcoming Date for a reminder from `fromDate`.
 * Returns null if the reminder has expired (e.g., past one-time or past endDate).
 */
export function getNextOccurrenceDateTime(
  reminder: Reminder,
  fromDate: Date = new Date()
): Date | null {
  if (reminder.times.length === 0) return null;
  const sortedTimes = sortTimesAscending(reminder.times);
  const startKey = toLocalDateKey(fromDate);

  // Search up to 400 days ahead (covers yearly & leap-year cleanly)
  const maxLookaheadDays = reminder.repeatType === 'yearly' ? 400 : 370;

  if (reminder.repeatType === 'once') {
    for (const t of sortedTimes) {
      const dt = combineDateAndTime(reminder.startDate, t);
      if (dt.getTime() > fromDate.getTime()) {
        return dt;
      }
    }
    return null;
  }

  const effectiveStart =
    startKey < reminder.startDate ? parseLocalDateKey(reminder.startDate) : fromDate;
  const searchBase = new Date(
    effectiveStart.getFullYear(),
    effectiveStart.getMonth(),
    effectiveStart.getDate()
  );

  for (let offset = 0; offset <= maxLookaheadDays; offset++) {
    const candidateDate = addDays(searchBase, offset);
    const candidateKey = toLocalDateKey(candidateDate);
    if (reminder.endDate && candidateKey > reminder.endDate) {
      return null;
    }
    if (!doesReminderOccurOnDate(reminder, candidateKey)) {
      continue;
    }
    for (const t of sortedTimes) {
      const dt = combineDateAndTime(candidateKey, t);
      if (dt.getTime() > fromDate.getTime()) {
        return dt;
      }
    }
  }

  return null;
}

/**
 * Returns the next N future occurrence DateTimes for non-native-repeating schedules
 * (like every_n_days or endDate-bounded reminders).
 */
export function getUpcomingOccurrences(
  reminder: Reminder,
  count: number,
  fromDate: Date = new Date()
): Array<{ dateKey: string; time: string; dateTime: Date }> {
  if (reminder.times.length === 0) return [];
  const sortedTimes = sortTimesAscending(reminder.times);
  const results: Array<{ dateKey: string; time: string; dateTime: Date }> = [];

  const maxDays = 400;
  const baseDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());

  for (let offset = 0; offset <= maxDays && results.length < count; offset++) {
    const d = addDays(baseDate, offset);
    const key = toLocalDateKey(d);
    if (reminder.endDate && key > reminder.endDate) break;
    if (!doesReminderOccurOnDate(reminder, key)) continue;

    for (const t of sortedTimes) {
      const dt = combineDateAndTime(key, t);
      if (dt.getTime() > fromDate.getTime()) {
        results.push({ dateKey: key, time: t, dateTime: dt });
        if (results.length >= count) break;
      }
    }
  }

  return results;
}

export function formatRepeatSummary(reminder: Reminder, timeFormat: TimeFormat): string {
  const timesSummary = sortTimesAscending(reminder.times)
    .map((t) => formatTime(t, timeFormat))
    .join(', ');

  switch (reminder.repeatType) {
    case 'once':
      return `Once · ${timesSummary}`;
    case 'daily':
      return reminder.times.length > 1
        ? `Daily (${reminder.times.length}x) · ${timesSummary}`
        : `Daily · ${timesSummary}`;
    case 'weekly': {
      const dayLabels = reminder.weekdays
        .slice()
        .sort((a, b) => a - b)
        .map((w) => WEEKDAYS.find((wd) => wd.value === w)?.short ?? '')
        .filter(Boolean)
        .join(', ');
      return `Weekly (${dayLabels || 'Custom'}) · ${timesSummary}`;
    }
    case 'monthly': {
      const dayStr =
        reminder.monthlyDay === -1
          ? 'Last day'
          : `Day ${reminder.monthlyDay ?? parseLocalDateKey(reminder.startDate).getDate()}`;
      return `Monthly (${dayStr}) · ${timesSummary}`;
    }
    case 'yearly': {
      const start = parseLocalDateKey(reminder.startDate);
      const m = reminder.yearlyMonth ?? start.getMonth() + 1;
      const d = reminder.yearlyDay ?? start.getDate();
      const monthShort = (MONTH_NAMES[m - 1] ?? '').slice(0, 3);
      return `Yearly (${monthShort} ${d}) · ${timesSummary}`;
    }
    case 'every_n_days':
      return `Every ${reminder.intervalDays ?? 2} days · ${timesSummary}`;
    default:
      return timesSummary;
  }
}

export function formatShortRepeatLabel(reminder: Reminder): string {
  switch (reminder.repeatType) {
    case 'once':
      return 'One-time';
    case 'daily':
      return reminder.times.length > 1 ? `Daily · ${reminder.times.length} times` : 'Daily';
    case 'weekly': {
      const dayLabels = reminder.weekdays
        .slice()
        .sort((a, b) => a - b)
        .map((w) => WEEKDAYS.find((wd) => wd.value === w)?.short ?? '')
        .filter(Boolean)
        .join(', ');
      return dayLabels ? `Weekly · ${dayLabels}` : 'Weekly';
    }
    case 'monthly':
      return reminder.monthlyDay === -1
        ? 'Monthly · Last day'
        : `Monthly · Day ${reminder.monthlyDay ?? 1}`;
    case 'yearly': {
      const m = reminder.yearlyMonth ?? 1;
      const d = reminder.yearlyDay ?? 1;
      return `Yearly · ${(MONTH_NAMES[m - 1] ?? '').slice(0, 3)} ${d}`;
    }
    case 'every_n_days':
      return `Every ${reminder.intervalDays ?? 2} days`;
    default:
      return '';
  }
}

