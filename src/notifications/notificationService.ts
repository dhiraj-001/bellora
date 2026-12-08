import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getChannelIdForSound, ensureNotificationChannels } from './notificationChannels';
import { registerNotificationCategories } from './notificationActions';
import { SoundId } from '../types/reminder';
import { SOUND_MAP } from '../constants/sounds';
import { getNotificationPermissionState } from './notificationPermissions';

let handlerConfigured = false;

export function configureForegroundNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  handlerConfigured = true;
}

export async function initializeNotifications(): Promise<void> {
  configureForegroundNotificationHandler();
  await ensureNotificationChannels();
  await registerNotificationCategories();
}

export async function sendTestNotification(soundId: SoundId): Promise<{
  sent: boolean;
  message: string;
}> {
  if (Platform.OS === 'web') {
    return {
      sent: false,
      message: 'Local notifications are supported on iOS and Android devices.',
    };
  }

  const perms = await getNotificationPermissionState();
  if (!perms.granted) {
    return {
      sent: false,
      message: 'Notification permission is disabled. Enable it in system settings.',
    };
  }

  await ensureNotificationChannels();
  const channelId = getChannelIdForSound(soundId);
  const soundMeta = SOUND_MAP[soundId];
  const iosSound =
    soundId === 'silent'
      ? false
      : soundId === 'default'
      ? 'default'
      : soundMeta?.assetFilename ?? 'default';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Puwali Test Notification',
      body: `Sound profile: ${soundMeta?.label ?? 'Default'}. Your reminders are ready.`,
      sound: Platform.OS === 'ios' ? iosSound : undefined,
      ...(Platform.OS === 'android' ? { channelId } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId,
    },
  });

  return {
    sent: true,
    message: 'Test notification scheduled in 2 seconds.',
  };
}

