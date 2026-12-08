import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export interface NotificationPermissionState {
  granted: boolean;
  canAskAgain: boolean;
  status: Notifications.PermissionStatus;
  exactAlarmGranted: boolean;
  exactAlarmSupported: boolean;
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      canAskAgain: false,
      status: Notifications.PermissionStatus.UNDETERMINED,
      exactAlarmGranted: false,
      exactAlarmSupported: false,
    };
  }

  const perms = await Notifications.getPermissionsAsync();
  let exactAlarmGranted = true;
  let exactAlarmSupported = false;

  if (Platform.OS === 'android') {
    exactAlarmSupported = true;
    try {
      const exact = await Notifications.getExactAlarmPermissionsAsync();
      exactAlarmGranted = exact.granted;
    } catch {
      exactAlarmGranted = true;
    }
  }

  return {
    granted: perms.granted,
    canAskAgain: perms.canAskAgain,
    status: perms.status,
    exactAlarmGranted,
    exactAlarmSupported,
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') {
    return getNotificationPermissionState();
  }

  await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return getNotificationPermissionState();
}

export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const res = await Notifications.requestExactAlarmPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

