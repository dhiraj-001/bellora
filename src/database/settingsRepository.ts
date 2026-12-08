import { getDatabase } from './database';
import { AppSettings, SnoozeDuration, SoundId, ThemeMode, TimeFormat } from '../types/reminder';

export const DEFAULT_SETTINGS: AppSettings = {
  defaultSound: 'soft_bell',
  hapticsEnabled: true,
  themeMode: 'light',
  timeFormat: '12h',
  defaultSnoozeMinutes: 10,
  nagUntilDone: true,
};

export const settingsRepository = {
  async getAll(): Promise<AppSettings> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      'SELECT key, value FROM app_settings;'
    );
    const map = new Map<string, string>();
    for (const r of rows) {
      map.set(r.key, r.value);
    }

    const snoozeRaw = Number(map.get('defaultSnoozeMinutes'));
    const validSnooze: SnoozeDuration =
      snoozeRaw === 5 || snoozeRaw === 10 || snoozeRaw === 15 || snoozeRaw === 30
        ? snoozeRaw
        : DEFAULT_SETTINGS.defaultSnoozeMinutes;

    return {
      defaultSound: (map.get('defaultSound') as SoundId) || DEFAULT_SETTINGS.defaultSound,
      hapticsEnabled:
        map.has('hapticsEnabled')
          ? map.get('hapticsEnabled') === 'true'
          : DEFAULT_SETTINGS.hapticsEnabled,
      themeMode: (map.get('themeMode') as ThemeMode) || DEFAULT_SETTINGS.themeMode,
      timeFormat: (map.get('timeFormat') as TimeFormat) || DEFAULT_SETTINGS.timeFormat,
      defaultSnoozeMinutes: validSnooze,
      nagUntilDone:
        map.has('nagUntilDone')
          ? map.get('nagUntilDone') === 'true'
          : DEFAULT_SETTINGS.nagUntilDone,
    };
  },

  async set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
      [key, String(value)]
    );
  },

  async getFlag(key: string): Promise<boolean> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?;',
      [key]
    );
    return row?.value === 'true';
  },

  async setFlag(key: string, value: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
      [key, String(value)]
    );
  },
};

