declare function require(id: string): any;
const test = require('node:test');
const assert = require('node:assert/strict');
import {
  doesReminderOccurOnDate,
  getNextOccurrenceDateTime,
  getUpcomingOccurrences,
} from '../recurrenceUtils';
import { resolveMonthlyDay, resolveYearlyDay } from '../dateUtils';
import { formatTime } from '../timeUtils';
import type { Reminder } from '../../types/reminder';

function makeReminder(overrides: Partial<Reminder>): Reminder {
  return {
    id: 'rem_test',
    title: 'Test',
    category: 'personal',
    description: null,
    medicineInstructions: null,
    repeatType: 'once',
    times: ['09:00'],
    startDate: '2026-01-01',
    endDate: null,
    weekdays: [],
    monthlyDay: null,
    yearlyMonth: null,
    yearlyDay: null,
    intervalDays: null,
    soundId: 'default',
    enabled: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('monthly last day (-1) and day 31 handle short months and leap years', () => {
  assert.equal(resolveMonthlyDay(2026, 2, -1), 28);
  assert.equal(resolveMonthlyDay(2024, 2, -1), 29);
  assert.equal(resolveMonthlyDay(2026, 4, 31), 30);

  const rent = makeReminder({
    repeatType: 'monthly',
    monthlyDay: -1,
    startDate: '2026-01-31',
    times: ['10:00'],
  });
  assert.equal(doesReminderOccurOnDate(rent, '2026-02-28'), true);
  assert.equal(doesReminderOccurOnDate(rent, '2026-02-27'), false);
  assert.equal(doesReminderOccurOnDate(rent, '2026-04-30'), true);
});

test('yearly Feb 29 resolves cleanly on non-leap years', () => {
  assert.equal(resolveYearlyDay(2026, 2, 29), 28);
  assert.equal(resolveYearlyDay(2028, 2, 29), 29);

  const bday = makeReminder({
    repeatType: 'yearly',
    yearlyMonth: 2,
    yearlyDay: 29,
    startDate: '2024-02-29',
    times: ['08:00'],
  });
  assert.equal(doesReminderOccurOnDate(bday, '2026-02-28'), true);
  assert.equal(doesReminderOccurOnDate(bday, '2028-02-29'), true);
});

test('medicine multi-time daily schedule returns next slot accurately', () => {
  const med = makeReminder({
    category: 'medicine',
    title: 'Vitamin D',
    repeatType: 'daily',
    times: ['08:00', '14:00', '21:00'],
    startDate: '2026-12-01',
  });

  const next = getNextOccurrenceDateTime(med, new Date(2026, 11, 8, 10, 30, 0));
  if (!next) {
    throw new Error('Expected next occurrence to be non-null');
  }
  assert.equal(next.getHours(), 14);
  assert.equal(next.getMinutes(), 0);

  const upcoming = getUpcomingOccurrences(med, 4, new Date(2026, 11, 8, 10, 30, 0));
  assert.equal(upcoming.length, 4);
  assert.deepEqual(
    upcoming.map((u) => u.time),
    ['14:00', '21:00', '08:00', '14:00']
  );
});

test('weekly and every_n_days recurrence', () => {
  // 2026-12-08 is Tuesday (JS day 2 -> Expo weekday 3)
  const weekly = makeReminder({
    repeatType: 'weekly',
    weekdays: [3, 6], // Tue, Fri
    startDate: '2026-12-01',
  });
  assert.equal(doesReminderOccurOnDate(weekly, '2026-12-08'), true);
  assert.equal(doesReminderOccurOnDate(weekly, '2026-12-09'), false);
  assert.equal(doesReminderOccurOnDate(weekly, '2026-12-11'), true);

  const custom = makeReminder({
    repeatType: 'every_n_days',
    intervalDays: 3,
    startDate: '2026-12-01',
  });
  assert.equal(doesReminderOccurOnDate(custom, '2026-12-01'), true);
  assert.equal(doesReminderOccurOnDate(custom, '2026-12-04'), true);
  assert.equal(doesReminderOccurOnDate(custom, '2026-12-05'), false);
});

test('12h and 24h time formatting', () => {
  assert.equal(formatTime('00:05', '12h'), '12:05 AM');
  assert.equal(formatTime('14:30', '12h'), '2:30 PM');
  assert.equal(formatTime('14:30', '24h'), '14:30');
});
