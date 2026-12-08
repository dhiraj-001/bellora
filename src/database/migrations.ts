import type { SQLiteDatabase } from 'expo-sqlite';

const LATEST_VERSION = 1;

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        medicine_instructions TEXT,
        repeat_type TEXT NOT NULL,
        times_json TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT,
        weekdays_json TEXT NOT NULL,
        monthly_day INTEGER,
        yearly_month INTEGER,
        yearly_day INTEGER,
        interval_days INTEGER,
        sound_id TEXT NOT NULL DEFAULT 'default',
        enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reminder_history (
        id TEXT PRIMARY KEY NOT NULL,
        reminder_id TEXT NOT NULL,
        occurrence_date TEXT NOT NULL,
        occurrence_time TEXT NOT NULL,
        status TEXT NOT NULL,
        action_at TEXT NOT NULL,
        snoozed_until TEXT,
        FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE CASCADE,
        UNIQUE(reminder_id, occurrence_date, occurrence_time)
      );

      CREATE INDEX IF NOT EXISTS idx_history_date
        ON reminder_history(occurrence_date);

      CREATE INDEX IF NOT EXISTS idx_history_reminder
        ON reminder_history(reminder_id);

      CREATE TABLE IF NOT EXISTS scheduled_notifications (
        id TEXT PRIMARY KEY NOT NULL,
        reminder_id TEXT NOT NULL,
        notification_id TEXT NOT NULL,
        slot_time TEXT,
        is_snooze INTEGER NOT NULL DEFAULT 0,
        fire_at TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_sched_reminder
        ON scheduled_notifications(reminder_id);

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );

      PRAGMA user_version = ${LATEST_VERSION};
    `);
    currentVersion = 1;
  }
}

