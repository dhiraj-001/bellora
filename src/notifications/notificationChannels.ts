import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { SOUNDS } from '../constants/sounds';
import { SoundId } from '../types/reminder';

let channelsInitialized = false;

/**
 * Creates dedicated Android 8+ notification channels for each sound profile.
 * Android locks a channel's sound once created, so each sound needs its own channelId.
 */
export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android' || channelsInitialized) {
    return;
  }

  for (const sound of SOUNDS) {
    const isSilent = sound.id === 'silent';

    // Build channel options without undefined keys (Android ReadableArguments
    // can throw NPE if a key is present with an undefined/null collection).
    const channelInput: Notifications.NotificationChannelInput = {
      name: sound.androidChannelName,
      description: sound.description,
      importance: isSilent
        ? Notifications.AndroidImportance.DEFAULT
        : Notifications.AndroidImportance.HIGH,
      enableVibrate: !isSilent,
      enableLights: true,
      lightColor: '#A78BFA',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    };

    if (isSilent) {
      channelInput.sound = null;
    } else {
      channelInput.vibrationPattern = [0, 200, 120, 200];
      if (sound.assetFilename) {
        channelInput.sound = sound.assetFilename;
      }
      // For 'default', omit `sound` so Android uses Settings.System.DEFAULT_NOTIFICATION_URI
    }

    try {
      await Notifications.setNotificationChannelAsync(sound.androidChannelId, channelInput);
    } catch {
      // Fallback (e.g. in Expo Go where custom native .wav resources are not bundled):
      // retry without custom sound so channel creation still succeeds.
      try {
        const fallbackInput: Notifications.NotificationChannelInput = {
          name: sound.androidChannelName,
          description: sound.description,
          importance: isSilent
            ? Notifications.AndroidImportance.DEFAULT
            : Notifications.AndroidImportance.HIGH,
          enableVibrate: !isSilent,
        };
        if (isSilent) {
          fallbackInput.sound = null;
        }
        await Notifications.setNotificationChannelAsync(
          sound.androidChannelId,
          fallbackInput
        );
      } catch {
        // Ignore if OS blocks channel creation
      }
    }
  }

  channelsInitialized = true;
}

export function getChannelIdForSound(soundId: SoundId): string {
  const found = SOUNDS.find((s) => s.id === soundId);
  return found ? found.androidChannelId : 'puwali_default_v2';
}
