import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { SOUND_MAP } from '../constants/sounds';
import { reminderRepository } from '../database/reminderRepository';
import { settingsRepository } from '../database/settingsRepository';
import { Reminder, SoundId } from '../types/reminder';
import { toLocalDateKey } from '../utils/dateUtils';
import { getUpcomingOccurrences } from '../utils/recurrenceUtils';
import { combineDateAndTime, parseTimeString } from '../utils/timeUtils';
import { ensureNotificationChannels, getChannelIdForSound } from './notificationChannels';
import { getNotificationPermissionState } from './notificationPermissions';

export interface ScheduleResult {
  scheduledCount: number;
  usedExactDelivery: boolean;
  permissionMissing: boolean;
  errorMessage: string | null;
}

function buildNotificationBody(reminder: Reminder): string {
  if (reminder.category === 'medicine') {
    if (reminder.medicineInstructions) {
      return `It's time for your ${reminder.title} (${reminder.medicineInstructions}).`;
    }
    return `It's time for your ${reminder.title} reminder.`;
  }
  if (reminder.description) {
    return reminder.description;
  }
  return `It's time for ${reminder.title}.`;
}

function resolveNotificationSound(soundId: SoundId): string | boolean | undefined {
  if (soundId === 'silent') return false;
  if (soundId === 'default') return 'default';
  const meta = SOUND_MAP[soundId];
  return meta?.assetFilename ?? 'default';
}

function getCategoryIdentifier(reminder: Reminder): string {
  return reminder.category === 'medicine' ? 'bellora_medicine' : 'bellora_reminder';
}

export async function cancelReminderNotifications(
  reminderId: string,
  includeSnoozes: boolean = true
): Promise<void> {
  if (Platform.OS === 'web') {
    await reminderRepository.deleteScheduledNotificationsForReminder(reminderId, includeSnoozes);
    return;
  }

  const records = await reminderRepository.getScheduledNotifications(reminderId);
  for (const rec of records) {
    if (!includeSnoozes && rec.isSnooze) continue;
    try {
      await Notifications.cancelScheduledNotificationAsync(rec.notificationId);
    } catch {
      // Ignore if already fired or dismissed by OS
    }
  }
  await reminderRepository.deleteScheduledNotificationsForReminder(reminderId, includeSnoozes);
}

const FOLLOWUP_SLOT_SUFFIX = '::followup';
const FOLLOWUP_INTERVAL_MINUTES = 2;
const FOLLOWUP_COUNT = 5;

export function getFollowUpSlotKey(slotTime: string): string {
  return `${slotTime}${FOLLOWUP_SLOT_SUFFIX}`;
}

export async function cancelFollowUpNags(
  reminderId: string,
  slotTime: string
): Promise<void> {
  const followUpSlot = getFollowUpSlotKey(slotTime);
  if (Platform.OS === 'web') {
    await reminderRepository.deleteScheduledNotificationsBySlot(reminderId, followUpSlot);
    return;
  }

  const records = await reminderRepository.getScheduledNotifications(reminderId);
  for (const rec of records) {
    if (rec.slotTime !== followUpSlot) continue;
    try {
      await Notifications.cancelScheduledNotificationAsync(rec.notificationId);
    } catch {
      // Ignore if already fired or dismissed
    }
  }
  await reminderRepository.deleteScheduledNotificationsBySlot(reminderId, followUpSlot);
}

export async function scheduleFollowUpNagsForOccurrence(
  reminder: Reminder,
  baseDateTime: Date,
  slotTime: string
): Promise<void> {
  if (Platform.OS === 'web' || !reminder.enabled) return;

  const settings = await settingsRepository.getAll();
  if (!settings.nagUntilDone) return;

  const dateKey = toLocalDateKey(baseDateTime);
  const history = await reminderRepository.getHistoryForDate(dateKey);
  const alreadyCompleted = history.some(
    (h) =>
      h.reminderId === reminder.id &&
      h.occurrenceTime === slotTime &&
      h.status === 'completed'
  );
  if (alreadyCompleted) return;

  await cancelFollowUpNags(reminder.id, slotTime);

  const permState = await getNotificationPermissionState();
  if (!permState.granted) return;

  const delivery: Notifications.NotificationDelivery =
    Platform.OS === 'android' && permState.exactAlarmGranted
      ? 'alarmClock'
      : 'bestEffort';

  const channelId = getChannelIdForSound(reminder.soundId);
  const sound = resolveNotificationSound(reminder.soundId);
  const categoryIdentifier = getCategoryIdentifier(reminder);
  const followUpSlot = getFollowUpSlotKey(slotTime);
  const nowMs = Date.now();

  for (let i = 1; i <= FOLLOWUP_COUNT; i++) {
    const fireDate = new Date(
      baseDateTime.getTime() + i * FOLLOWUP_INTERVAL_MINUTES * 60 * 1000
    );
    if (fireDate.getTime() <= nowMs) continue;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${reminder.title} (Follow-up)`,
        body:
          reminder.category === 'medicine'
            ? `Reminder still pending — tap Taken when you've had your ${reminder.title}.`
            : `Reminder still pending — tap Done when finished.`,
        sound: Platform.OS === 'ios' ? sound : undefined,
        sticky: true,
        autoDismiss: false,
        categoryIdentifier,
        data: {
          reminderId: reminder.id,
          category: reminder.category,
          slotTime,
          occurrenceDate: dateKey,
          isFollowUp: true,
        },
        ...(Platform.OS === 'android' ? { channelId } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireDate,
        channelId,
        delivery,
      },
    });

    await reminderRepository.addScheduledNotification(
      reminder.id,
      id,
      followUpSlot,
      true,
      fireDate.toISOString()
    );
  }
}

export async function scheduleReminderNotifications(
  reminder: Reminder
): Promise<ScheduleResult> {
  // Always cancel existing notifications (including stale follow-ups) first to prevent duplicates
  await cancelReminderNotifications(reminder.id, true);

  if (!reminder.enabled) {
    return {
      scheduledCount: 0,
      usedExactDelivery: false,
      permissionMissing: false,
      errorMessage: null,
    };
  }

  if (Platform.OS === 'web') {
    return {
      scheduledCount: 0,
      usedExactDelivery: false,
      permissionMissing: false,
      errorMessage: null,
    };
  }

  await ensureNotificationChannels();
  const permState = await getNotificationPermissionState();
  if (!permState.granted) {
    return {
      scheduledCount: 0,
      usedExactDelivery: false,
      permissionMissing: true,
      errorMessage: 'Notification permission is not granted.',
    };
  }

  const delivery: Notifications.NotificationDelivery =
    Platform.OS === 'android' && permState.exactAlarmGranted
      ? 'alarmClock'
      : 'bestEffort';

  const channelId = getChannelIdForSound(reminder.soundId);
  const sound = resolveNotificationSound(reminder.soundId);
  const categoryIdentifier = getCategoryIdentifier(reminder);
  const body = buildNotificationBody(reminder);
  const now = new Date();

  let scheduledCount = 0;

  const scheduleSingle = async (
    trigger: Notifications.NotificationTriggerInput,
    slotTime: string,
    fireAt: Date | null = null
  ) => {
    const content: Notifications.NotificationContentInput = {
      title: reminder.title,
      body,
      sound: Platform.OS === 'ios' ? sound : undefined,
      sticky: true,
      autoDismiss: false,
      categoryIdentifier,
      data: {
        reminderId: reminder.id,
        category: reminder.category,
        slotTime,
        occurrenceDate: fireAt ? fireAt.toISOString().slice(0, 10) : null,
      },
      ...(Platform.OS === 'android' ? { channelId } : {}),
    };

    const id = await Notifications.scheduleNotificationAsync({
      content,
      trigger,
    });
    await reminderRepository.addScheduledNotification(
      reminder.id,
      id,
      slotTime,
      false,
      fireAt ? fireAt.toISOString() : null
    );
    scheduledCount++;
  };

  try {
    const hasEndDate = Boolean(reminder.endDate);

    // 1. One-time reminders
    if (reminder.repeatType === 'once') {
      for (const t of reminder.times) {
        const dt = combineDateAndTime(reminder.startDate, t);
        if (dt.getTime() > now.getTime()) {
          await scheduleSingle(
            {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: dt,
              channelId,
              delivery,
            },
            t,
            dt
          );
        }
      }
    }
    // 2. Daily without endDate -> native repeating DAILY trigger per time slot
    else if (reminder.repeatType === 'daily' && !hasEndDate) {
      for (const t of reminder.times) {
        const { hour, minute } = parseTimeString(t);
        await scheduleSingle(
          {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId,
            delivery,
          },
          t
        );
      }
    }
    // 3. Weekly without endDate -> native repeating WEEKLY trigger per weekday & time slot
    else if (reminder.repeatType === 'weekly' && !hasEndDate) {
      for (const weekday of reminder.weekdays) {
        for (const t of reminder.times) {
          const { hour, minute } = parseTimeString(t);
          await scheduleSingle(
            {
              type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
              weekday,
              hour,
              minute,
              channelId,
              delivery,
            },
            t
          );
        }
      }
    }
    // 4. Monthly on fixed day <= 28 without endDate -> native repeating MONTHLY trigger
    else if (
      reminder.repeatType === 'monthly' &&
      !hasEndDate &&
      reminder.monthlyDay !== null &&
      reminder.monthlyDay >= 1 &&
      reminder.monthlyDay <= 28
    ) {
      for (const t of reminder.times) {
        const { hour, minute } = parseTimeString(t);
        await scheduleSingle(
          {
            type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
            day: reminder.monthlyDay,
            hour,
            minute,
            channelId,
            delivery,
          },
          t
        );
      }
    }
    // 5. Yearly without endDate (except Feb 29 which needs leap-year resolution)
    else if (
      reminder.repeatType === 'yearly' &&
      !hasEndDate &&
      reminder.yearlyMonth !== null &&
      reminder.yearlyDay !== null &&
      !(reminder.yearlyMonth === 2 && reminder.yearlyDay === 29)
    ) {
      for (const t of reminder.times) {
        const { hour, minute } = parseTimeString(t);
        await scheduleSingle(
          {
            type: Notifications.SchedulableTriggerInputTypes.YEARLY,
            month: reminder.yearlyMonth - 1, // JS Date month 0-11
            day: reminder.yearlyDay,
            hour,
            minute,
            channelId,
            delivery,
          },
          t
        );
      }
    }
    // 6. Bounded endDate, every_n_days, month-end (-1 or 29..31), or Feb 29 -> schedule next batch of resolved DATE triggers
    else {
      const occurrences = getUpcomingOccurrences(reminder, 12, now);
      for (const occ of occurrences) {
        await scheduleSingle(
          {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: occ.dateTime,
            channelId,
            delivery,
          },
          occ.time,
          occ.dateTime
        );
      }
    }

    // Schedule 2-minute follow-up nudges for the next upcoming occurrence until marked Done/Taken
    const nextOcc = getUpcomingOccurrences(reminder, 1, now)[0];
    if (nextOcc) {
      await scheduleFollowUpNagsForOccurrence(
        reminder,
        nextOcc.dateTime,
        nextOcc.time
      );
    }

    return {
      scheduledCount,
      usedExactDelivery: delivery === 'alarmClock',
      permissionMissing: false,
      errorMessage: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to schedule notification';
    return {
      scheduledCount,
      usedExactDelivery: false,
      permissionMissing: false,
      errorMessage: message,
    };
  }
}

export async function scheduleSnoozeNotification(
  reminder: Reminder,
  slotTime: string,
  snoozeMinutes: number
): Promise<Date | null> {
  if (Platform.OS === 'web') return null;

  await ensureNotificationChannels();
  const permState = await getNotificationPermissionState();
  if (!permState.granted) return null;

  const snoozeDate = new Date(Date.now() + snoozeMinutes * 60 * 1000);
  const channelId = getChannelIdForSound(reminder.soundId);
  const sound = resolveNotificationSound(reminder.soundId);
  const delivery: Notifications.NotificationDelivery =
    Platform.OS === 'android' && permState.exactAlarmGranted
      ? 'alarmClock'
      : 'bestEffort';

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `${reminder.title} (Snoozed)`,
      body: buildNotificationBody(reminder),
      sound: Platform.OS === 'ios' ? sound : undefined,
      sticky: true,
      autoDismiss: false,
      categoryIdentifier: getCategoryIdentifier(reminder),
      data: {
        reminderId: reminder.id,
        category: reminder.category,
        slotTime,
        isSnooze: true,
      },
      ...(Platform.OS === 'android' ? { channelId } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: snoozeDate,
      channelId,
      delivery,
    },
  });

  await reminderRepository.addScheduledNotification(
    reminder.id,
    id,
    slotTime,
    true,
    snoozeDate.toISOString()
  );

  return snoozeDate;
}

/**
 * Reconciles SQLite reminders with OS scheduled notifications on app launch.
 * Cleans up orphaned notifications and ensures enabled reminders are scheduled.
 */
export async function reconcileScheduledNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;

  const permState = await getNotificationPermissionState();
  if (!permState.granted) return;

  const [reminders, osScheduled] = await Promise.all([
    reminderRepository.getAll(),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);

  const osIds = new Set(osScheduled.map((n) => n.identifier));

  for (const reminder of reminders) {
    const dbRecords = await reminderRepository.getScheduledNotifications(reminder.id);
    if (!reminder.enabled) {
      if (dbRecords.length > 0) {
        await cancelReminderNotifications(reminder.id, true);
      }
      continue;
    }

    const nonSnoozeRecords = dbRecords.filter((r) => !r.isSnooze);
    const anyMissingFromOs = nonSnoozeRecords.some((r) => !osIds.has(r.notificationId));

    // Re-schedule if no active non-snooze notifications exist or OS dropped them (e.g. reboot/app update)
    if (nonSnoozeRecords.length === 0 || anyMissingFromOs) {
      // Only reschedule if reminder still has future occurrences
      if (reminder.repeatType === 'once') {
        const hasFuture = reminder.times.some(
          (t) => combineDateAndTime(reminder.startDate, t).getTime() > Date.now()
        );
        if (hasFuture) {
          await scheduleReminderNotifications(reminder);
        }
      } else {
        await scheduleReminderNotifications(reminder);
      }
    }
  }
}

