import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { reminderRepository } from '../database/reminderRepository';
import { settingsRepository } from '../database/settingsRepository';
import { toLocalDateKey } from '../utils/dateUtils';
import {
  cancelFollowUpNags,
  scheduleSnoozeNotification,
} from './notificationScheduler';

export const ACTION_DONE = 'BELLORA_DONE';
export const ACTION_TAKEN = 'BELLORA_TAKEN';
export const ACTION_SNOOZE = 'BELLORA_SNOOZE';

export async function registerNotificationCategories(): Promise<void> {
  if (Platform.OS === 'web') return;

  await Notifications.setNotificationCategoryAsync('bellora_reminder', [
    {
      identifier: ACTION_DONE,
      buttonTitle: 'Done',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: 'Snooze',
      options: { opensAppToForeground: false },
    },
  ]);

  await Notifications.setNotificationCategoryAsync('bellora_medicine', [
    {
      identifier: ACTION_TAKEN,
      buttonTitle: 'Taken',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: 'Snooze',
      options: { opensAppToForeground: false },
    },
  ]);
}

export interface NotificationTapResult {
  action: 'open' | 'completed' | 'snoozed';
  reminderId: string;
}

export async function handleNotificationResponse(
  response: Notifications.NotificationResponse
): Promise<NotificationTapResult | null> {
  const data = response.notification.request.content.data as
    | { reminderId?: string; slotTime?: string }
    | undefined;

  const reminderId = data?.reminderId;
  if (!reminderId) return null;

  const actionId = response.actionIdentifier;
  const dateKey = toLocalDateKey(new Date());
  const slotTime = data?.slotTime || '09:00';

  if (actionId === ACTION_DONE || actionId === ACTION_TAKEN) {
    await reminderRepository.upsertHistory(reminderId, dateKey, slotTime, 'completed', null);
    await cancelFollowUpNags(reminderId, slotTime);
    try {
      await Notifications.dismissNotificationAsync(response.notification.request.identifier);
    } catch {
      // Ignore if already dismissed
    }
    return { action: 'completed', reminderId };
  }

  if (actionId === ACTION_SNOOZE) {
    await cancelFollowUpNags(reminderId, slotTime);
    const reminder = await reminderRepository.getById(reminderId);
    if (reminder) {
      const settings = await settingsRepository.getAll();
      const snoozedUntil = await scheduleSnoozeNotification(
        reminder,
        slotTime,
        settings.defaultSnoozeMinutes
      );
      await reminderRepository.upsertHistory(
        reminderId,
        dateKey,
        slotTime,
        'snoozed',
        snoozedUntil ? snoozedUntil.toISOString() : null
      );
    }
    try {
      await Notifications.dismissNotificationAsync(response.notification.request.identifier);
    } catch {
      // Ignore if already dismissed
    }
    return { action: 'snoozed', reminderId };
  }

  return { action: 'open', reminderId };
}

