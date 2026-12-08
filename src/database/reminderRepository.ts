import { getDatabase } from './database';
import {
  CreateReminderInput,
  Reminder,
  ReminderCategory,
  ReminderHistoryEntry,
  RepeatType,
  ScheduledNotificationRecord,
  SoundId,
  UpdateReminderInput,
} from '../types/reminder';

interface ReminderRow {
  id: string;
  title: string;
  category: string;
  description: string | null;
  medicine_instructions: string | null;
  repeat_type: string;
  times_json: string;
  start_date: string;
  end_date: string | null;
  weekdays_json: string;
  monthly_day: number | null;
  yearly_month: number | null;
  yearly_day: number | null;
  interval_days: number | null;
  sound_id: string;
  enabled: number;
  created_at: string;
  updated_at: string;
}

interface HistoryRow {
  id: string;
  reminder_id: string;
  occurrence_date: string;
  occurrence_time: string;
  status: string;
  action_at: string;
  snoozed_until: string | null;
}

interface ScheduledRow {
  id: string;
  reminder_id: string;
  notification_id: string;
  slot_time: string | null;
  is_snooze: number;
  fire_at: string | null;
  created_at: string;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

function mapReminderRow(row: ReminderRow): Reminder {
  return {
    id: row.id,
    title: row.title,
    category: row.category as ReminderCategory,
    description: row.description,
    medicineInstructions: row.medicine_instructions,
    repeatType: row.repeat_type as RepeatType,
    times: safeJsonParse<string[]>(row.times_json, ['09:00']),
    startDate: row.start_date,
    endDate: row.end_date,
    weekdays: safeJsonParse<number[]>(row.weekdays_json, []),
    monthlyDay: row.monthly_day,
    yearlyMonth: row.yearly_month,
    yearlyDay: row.yearly_day,
    intervalDays: row.interval_days,
    soundId: (row.sound_id || 'default') as SoundId,
    enabled: row.enabled === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const reminderRepository = {
  async getAll(): Promise<Reminder[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ReminderRow>(
      'SELECT * FROM reminders ORDER BY created_at DESC;'
    );
    return rows.map(mapReminderRow);
  },

  async getById(id: string): Promise<Reminder | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ReminderRow>(
      'SELECT * FROM reminders WHERE id = ?;',
      [id]
    );
    return row ? mapReminderRow(row) : null;
  },

  async create(input: CreateReminderInput): Promise<Reminder> {
    const db = await getDatabase();
    const id = generateId('rem');
    const now = new Date().toISOString();

    const reminder: Reminder = {
      id,
      title: input.title.trim(),
      category: input.category,
      description: input.description?.trim() || null,
      medicineInstructions: input.medicineInstructions?.trim() || null,
      repeatType: input.repeatType,
      times: input.times.length > 0 ? input.times : ['09:00'],
      startDate: input.startDate,
      endDate: input.endDate || null,
      weekdays: input.weekdays ?? [],
      monthlyDay: input.monthlyDay ?? null,
      yearlyMonth: input.yearlyMonth ?? null,
      yearlyDay: input.yearlyDay ?? null,
      intervalDays: input.intervalDays ?? null,
      soundId: input.soundId ?? 'default',
      enabled: input.enabled ?? true,
      createdAt: now,
      updatedAt: now,
    };

    await db.runAsync(
      `INSERT INTO reminders (
        id, title, category, description, medicine_instructions,
        repeat_type, times_json, start_date, end_date, weekdays_json,
        monthly_day, yearly_month, yearly_day, interval_days,
        sound_id, enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        reminder.id,
        reminder.title,
        reminder.category,
        reminder.description,
        reminder.medicineInstructions,
        reminder.repeatType,
        JSON.stringify(reminder.times),
        reminder.startDate,
        reminder.endDate,
        JSON.stringify(reminder.weekdays),
        reminder.monthlyDay,
        reminder.yearlyMonth,
        reminder.yearlyDay,
        reminder.intervalDays,
        reminder.soundId,
        reminder.enabled ? 1 : 0,
        reminder.createdAt,
        reminder.updatedAt,
      ]
    );

    return reminder;
  },

  async update(input: UpdateReminderInput): Promise<Reminder | null> {
    const existing = await this.getById(input.id);
    if (!existing) return null;

    const db = await getDatabase();
    const now = new Date().toISOString();
    const updated: Reminder = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description:
        input.description !== undefined
          ? input.description?.trim() || null
          : existing.description,
      medicineInstructions:
        input.medicineInstructions !== undefined
          ? input.medicineInstructions?.trim() || null
          : existing.medicineInstructions,
      updatedAt: now,
    };

    await db.runAsync(
      `UPDATE reminders SET
        title = ?, category = ?, description = ?, medicine_instructions = ?,
        repeat_type = ?, times_json = ?, start_date = ?, end_date = ?,
        weekdays_json = ?, monthly_day = ?, yearly_month = ?, yearly_day = ?,
        interval_days = ?, sound_id = ?, enabled = ?, updated_at = ?
      WHERE id = ?;`,
      [
        updated.title,
        updated.category,
        updated.description,
        updated.medicineInstructions,
        updated.repeatType,
        JSON.stringify(updated.times),
        updated.startDate,
        updated.endDate,
        JSON.stringify(updated.weekdays),
        updated.monthlyDay,
        updated.yearlyMonth,
        updated.yearlyDay,
        updated.intervalDays,
        updated.soundId,
        updated.enabled ? 1 : 0,
        updated.updatedAt,
        updated.id,
      ]
    );

    return updated;
  },

  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM reminders WHERE id = ?;', [id]);
  },

  async getHistoryForDate(dateKey: string): Promise<ReminderHistoryEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<HistoryRow>(
      'SELECT * FROM reminder_history WHERE occurrence_date = ?;',
      [dateKey]
    );
    return rows.map((r) => ({
      id: r.id,
      reminderId: r.reminder_id,
      occurrenceDate: r.occurrence_date,
      occurrenceTime: r.occurrence_time,
      status: r.status as 'completed' | 'snoozed',
      actionAt: r.action_at,
      snoozedUntil: r.snoozed_until,
    }));
  },

  async getHistoryForReminder(
    reminderId: string,
    limit: number = 30
  ): Promise<ReminderHistoryEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<HistoryRow>(
      `SELECT * FROM reminder_history
       WHERE reminder_id = ?
       ORDER BY occurrence_date DESC, occurrence_time DESC
       LIMIT ?;`,
      [reminderId, limit]
    );
    return rows.map((r) => ({
      id: r.id,
      reminderId: r.reminder_id,
      occurrenceDate: r.occurrence_date,
      occurrenceTime: r.occurrence_time,
      status: r.status as 'completed' | 'snoozed',
      actionAt: r.action_at,
      snoozedUntil: r.snoozed_until,
    }));
  },

  async upsertHistory(
    reminderId: string,
    occurrenceDate: string,
    occurrenceTime: string,
    status: 'completed' | 'snoozed',
    snoozedUntil: string | null = null
  ): Promise<void> {
    const db = await getDatabase();
    const id = generateId('hist');
    const actionAt = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO reminder_history (
        id, reminder_id, occurrence_date, occurrence_time, status, action_at, snoozed_until
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(reminder_id, occurrence_date, occurrence_time)
      DO UPDATE SET
        status = excluded.status,
        action_at = excluded.action_at,
        snoozed_until = excluded.snoozed_until;`,
      [id, reminderId, occurrenceDate, occurrenceTime, status, actionAt, snoozedUntil]
    );
  },

  async clearHistoryEntry(
    reminderId: string,
    occurrenceDate: string,
    occurrenceTime: string
  ): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `DELETE FROM reminder_history
       WHERE reminder_id = ? AND occurrence_date = ? AND occurrence_time = ?;`,
      [reminderId, occurrenceDate, occurrenceTime]
    );
  },

  async getScheduledNotifications(
    reminderId: string
  ): Promise<ScheduledNotificationRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ScheduledRow>(
      'SELECT * FROM scheduled_notifications WHERE reminder_id = ?;',
      [reminderId]
    );
    return rows.map((r) => ({
      id: r.id,
      reminderId: r.reminder_id,
      notificationId: r.notification_id,
      slotTime: r.slot_time,
      isSnooze: r.is_snooze === 1,
      fireAt: r.fire_at,
      createdAt: r.created_at,
    }));
  },

  async getAllScheduledNotifications(): Promise<ScheduledNotificationRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ScheduledRow>(
      'SELECT * FROM scheduled_notifications;'
    );
    return rows.map((r) => ({
      id: r.id,
      reminderId: r.reminder_id,
      notificationId: r.notification_id,
      slotTime: r.slot_time,
      isSnooze: r.is_snooze === 1,
      fireAt: r.fire_at,
      createdAt: r.created_at,
    }));
  },

  async addScheduledNotification(
    reminderId: string,
    notificationId: string,
    slotTime: string | null,
    isSnooze: boolean = false,
    fireAt: string | null = null
  ): Promise<void> {
    const db = await getDatabase();
    const id = generateId('sched');
    await db.runAsync(
      `INSERT INTO scheduled_notifications (
        id, reminder_id, notification_id, slot_time, is_snooze, fire_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        reminderId,
        notificationId,
        slotTime,
        isSnooze ? 1 : 0,
        fireAt,
        new Date().toISOString(),
      ]
    );
  },

  async deleteScheduledNotificationsForReminder(
    reminderId: string,
    includeSnoozes: boolean = true
  ): Promise<void> {
    const db = await getDatabase();
    if (includeSnoozes) {
      await db.runAsync(
        'DELETE FROM scheduled_notifications WHERE reminder_id = ?;',
        [reminderId]
      );
    } else {
      await db.runAsync(
        'DELETE FROM scheduled_notifications WHERE reminder_id = ? AND is_snooze = 0;',
        [reminderId]
      );
    }
  },

  async deleteScheduledNotificationsBySlot(
    reminderId: string,
    slotTime: string
  ): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'DELETE FROM scheduled_notifications WHERE reminder_id = ? AND slot_time = ?;',
      [reminderId, slotTime]
    );
  },
};

