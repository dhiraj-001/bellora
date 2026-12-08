export type ReminderCategory =
  | 'medicine'
  | 'daily'
  | 'personal'
  | 'health'
  | 'work'
  | 'bills'
  | 'events'
  | 'other';

export type RepeatType =
  | 'once'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'every_n_days';

export type SoundId =
  | 'default'
  | 'soft_bell'
  | 'gentle_chime'
  | 'morning_harp'
  | 'crystal_drop'
  | 'warm_marimba'
  | 'zen_gong'
  | 'digital_alert'
  | 'classic_bell'
  | 'silent';

export type ThemeMode = 'system' | 'dark' | 'light';
export type TimeFormat = '12h' | '24h';
export type SnoozeDuration = 5 | 10 | 15 | 30;

export interface Reminder {
  id: string;
  title: string;
  category: ReminderCategory;
  description: string | null;
  medicineInstructions: string | null;
  repeatType: RepeatType;
  /** Array of "HH:mm" strings, e.g. ["08:00", "14:00", "21:00"] */
  times: string[];
  /** Local date string "YYYY-MM-DD" */
  startDate: string;
  /** Optional local date string "YYYY-MM-DD" */
  endDate: string | null;
  /** 1 = Sunday ... 7 = Saturday (Expo Calendar weekday convention) */
  weekdays: number[];
  /** 1-31, or -1 for "Last day of the month" */
  monthlyDay: number | null;
  /** 1-12 */
  yearlyMonth: number | null;
  /** 1-31 */
  yearlyDay: number | null;
  /** For 'every_n_days' custom repeat */
  intervalDays: number | null;
  soundId: SoundId;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReminderInput {
  title: string;
  category: ReminderCategory;
  description?: string | null;
  medicineInstructions?: string | null;
  repeatType: RepeatType;
  times: string[];
  startDate: string;
  endDate?: string | null;
  weekdays?: number[];
  monthlyDay?: number | null;
  yearlyMonth?: number | null;
  yearlyDay?: number | null;
  intervalDays?: number | null;
  soundId?: SoundId;
  enabled?: boolean;
}

export interface UpdateReminderInput extends Partial<CreateReminderInput> {
  id: string;
}

export type OccurrenceStatus = 'pending' | 'completed' | 'snoozed';

export interface ReminderHistoryEntry {
  id: string;
  reminderId: string;
  /** Date key "YYYY-MM-DD" */
  occurrenceDate: string;
  /** Time key "HH:mm" */
  occurrenceTime: string;
  status: 'completed' | 'snoozed';
  actionAt: string;
  snoozedUntil: string | null;
}

export interface ScheduledNotificationRecord {
  id: string;
  reminderId: string;
  notificationId: string;
  slotTime: string | null;
  isSnooze: boolean;
  fireAt: string | null;
  createdAt: string;
}

export interface TodayOccurrence {
  key: string;
  reminder: Reminder;
  occurrenceDate: string;
  occurrenceTime: string;
  scheduledDateTime: Date;
  status: OccurrenceStatus;
  completedAt: string | null;
  snoozedUntil: string | null;
}

export interface AppSettings {
  defaultSound: SoundId;
  hapticsEnabled: boolean;
  themeMode: ThemeMode;
  timeFormat: TimeFormat;
  defaultSnoozeMinutes: SnoozeDuration;
  nagUntilDone: boolean;
}

