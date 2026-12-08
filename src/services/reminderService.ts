import { reminderRepository } from '../database/reminderRepository';
import { settingsRepository } from '../database/settingsRepository';
import {
  cancelReminderNotifications,
  scheduleReminderNotifications,
  scheduleSnoozeNotification,
  ScheduleResult,
} from '../notifications/notificationScheduler';
import {
  CreateReminderInput,
  Reminder,
  TodayOccurrence,
  UpdateReminderInput,
} from '../types/reminder';
import { toLocalDateKey } from '../utils/dateUtils';
import { doesReminderOccurOnDate } from '../utils/recurrenceUtils';
import { combineDateAndTime, sortTimesAscending } from '../utils/timeUtils';

export interface SaveReminderResult {
  reminder: Reminder;
  scheduleResult: ScheduleResult;
}

export const reminderService = {
  async getAllReminders(): Promise<Reminder[]> {
    return reminderRepository.getAll();
  },

  async getReminderById(id: string): Promise<Reminder | null> {
    return reminderRepository.getById(id);
  },

  async createReminder(input: CreateReminderInput): Promise<SaveReminderResult> {
    const reminder = await reminderRepository.create(input);
    const scheduleResult = await scheduleReminderNotifications(reminder);
    return { reminder, scheduleResult };
  },

  async updateReminder(input: UpdateReminderInput): Promise<SaveReminderResult | null> {
    const reminder = await reminderRepository.update(input);
    if (!reminder) return null;
    const scheduleResult = await scheduleReminderNotifications(reminder);
    return { reminder, scheduleResult };
  },

  async deleteReminder(id: string): Promise<void> {
    await cancelReminderNotifications(id, true);
    await reminderRepository.remove(id);
  },

  async toggleReminderEnabled(id: string, enabled: boolean): Promise<SaveReminderResult | null> {
    const reminder = await reminderRepository.update({ id, enabled });
    if (!reminder) return null;
    if (enabled) {
      const scheduleResult = await scheduleReminderNotifications(reminder);
      return { reminder, scheduleResult };
    } else {
      await cancelReminderNotifications(id, true);
      return {
        reminder,
        scheduleResult: {
          scheduledCount: 0,
          usedExactDelivery: false,
          permissionMissing: false,
          errorMessage: null,
        },
      };
    }
  },

  async markOccurrenceCompleted(
    reminderId: string,
    occurrenceDate: string,
    occurrenceTime: string
  ): Promise<void> {
    await reminderRepository.upsertHistory(
      reminderId,
      occurrenceDate,
      occurrenceTime,
      'completed',
      null
    );
  },

  async markOccurrencePending(
    reminderId: string,
    occurrenceDate: string,
    occurrenceTime: string
  ): Promise<void> {
    await reminderRepository.clearHistoryEntry(reminderId, occurrenceDate, occurrenceTime);
  },

  async snoozeOccurrence(
    reminder: Reminder,
    occurrenceDate: string,
    occurrenceTime: string,
    customMinutes?: number
  ): Promise<Date | null> {
    const settings = await settingsRepository.getAll();
    const minutes = customMinutes ?? settings.defaultSnoozeMinutes;
    const snoozedUntil = await scheduleSnoozeNotification(reminder, occurrenceTime, minutes);
    await reminderRepository.upsertHistory(
      reminder.id,
      occurrenceDate,
      occurrenceTime,
      'snoozed',
      snoozedUntil ? snoozedUntil.toISOString() : null
    );
    return snoozedUntil;
  },

  async getTodayOccurrences(date: Date = new Date()): Promise<TodayOccurrence[]> {
    const dateKey = toLocalDateKey(date);
    const [reminders, history] = await Promise.all([
      reminderRepository.getAll(),
      reminderRepository.getHistoryForDate(dateKey),
    ]);

    const historyMap = new Map(
      history.map((h) => [`${h.reminderId}__${h.occurrenceTime}`, h])
    );

    const occurrences: TodayOccurrence[] = [];

    for (const reminder of reminders) {
      if (!reminder.enabled) continue;
      if (!doesReminderOccurOnDate(reminder, dateKey)) continue;

      const sortedTimes = sortTimesAscending(reminder.times);
      for (const time of sortedTimes) {
        const hist = historyMap.get(`${reminder.id}__${time}`);
        const scheduledDateTime = combineDateAndTime(dateKey, time);
        occurrences.push({
          key: `${reminder.id}__${dateKey}__${time}`,
          reminder,
          occurrenceDate: dateKey,
          occurrenceTime: time,
          scheduledDateTime,
          status: hist?.status ?? 'pending',
          completedAt: hist?.status === 'completed' ? hist.actionAt : null,
          snoozedUntil: hist?.status === 'snoozed' ? hist.snoozedUntil : null,
        });
      }
    }

    occurrences.sort(
      (a, b) => a.scheduledDateTime.getTime() - b.scheduledDateTime.getTime()
    );

    return occurrences;
  },
};

