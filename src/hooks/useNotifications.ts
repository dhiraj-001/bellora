import { useBellora } from '../context/BelloraContext';

export function useNotifications() {
  const {
    permissionState,
    refreshPermissions,
    askNotificationPermission,
    askExactAlarmPermission,
  } = useBellora();

  return {
    permissionState,
    refreshPermissions,
    askNotificationPermission,
    askExactAlarmPermission,
  };
}

