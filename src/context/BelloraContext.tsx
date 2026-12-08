import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { BelloraTheme, DARK_THEME, LIGHT_THEME } from '../constants/colors';
import { DEFAULT_SETTINGS, settingsRepository } from '../database/settingsRepository';
import {
  getNotificationPermissionState,
  NotificationPermissionState,
  requestExactAlarmPermission,
  requestNotificationPermission,
} from '../notifications/notificationPermissions';
import { handleNotificationResponse } from '../notifications/notificationActions';
import { reconcileScheduledNotifications } from '../notifications/notificationScheduler';
import { initializeNotifications } from '../notifications/notificationService';
import { reminderService, SaveReminderResult } from '../services/reminderService';
import {
  AppSettings,
  CreateReminderInput,
  Reminder,
  TodayOccurrence,
  UpdateReminderInput,
} from '../types/reminder';

interface BelloraContextValue {
  isReady: boolean;
  theme: BelloraTheme;
  settings: AppSettings;
  reminders: Reminder[];
  todayOccurrences: TodayOccurrence[];
  permissionState: NotificationPermissionState;
  showExactAlarmPrompt: boolean;
  dismissExactAlarmPrompt: () => void;
  refreshAll: () => Promise<void>;
  refreshPermissions: () => Promise<NotificationPermissionState>;
  askNotificationPermission: () => Promise<NotificationPermissionState>;
  askExactAlarmPermission: () => Promise<boolean>;
  createReminder: (input: CreateReminderInput) => Promise<SaveReminderResult>;
  updateReminder: (input: UpdateReminderInput) => Promise<SaveReminderResult | null>;
  deleteReminder: (id: string) => Promise<void>;
  toggleReminder: (id: string, enabled: boolean) => Promise<SaveReminderResult | null>;
  toggleOccurrenceComplete: (occ: TodayOccurrence) => Promise<void>;
  snoozeOccurrence: (occ: TodayOccurrence, minutes?: number) => Promise<Date | null>;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => Promise<void>;
  triggerHaptic: (type?: 'light' | 'medium' | 'success') => void;
}

const BelloraContext = createContext<BelloraContextValue | null>(null);

export function BelloraProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const router = useRouter();

  const [isReady, setIsReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [todayOccurrences, setTodayOccurrences] = useState<TodayOccurrence[]>([]);
  const [permissionState, setPermissionState] = useState<NotificationPermissionState>({
    granted: false,
    canAskAgain: true,
    status: Notifications.PermissionStatus.UNDETERMINED,
    exactAlarmGranted: true,
    exactAlarmSupported: false,
  });
  const [showExactAlarmPrompt, setShowExactAlarmPrompt] = useState(false);

  const refreshAll = useCallback(async () => {
    const [loadedSettings, loadedReminders, loadedToday, perms] = await Promise.all([
      settingsRepository.getAll(),
      reminderService.getAllReminders(),
      reminderService.getTodayOccurrences(),
      getNotificationPermissionState(),
    ]);
    setSettings(loadedSettings);
    setReminders(loadedReminders);
    setTodayOccurrences(loadedToday);
    setPermissionState(perms);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initializeNotifications();

        // Request notification permission on startup if not yet granted and promptable
        let perms = await getNotificationPermissionState();
        if (!perms.granted && perms.canAskAgain) {
          perms = await requestNotificationPermission();
        }

        await reconcileScheduledNotifications();
        if (mounted) {
          await refreshAll();
          if (
            Platform.OS === 'android' &&
            perms.exactAlarmSupported &&
            !perms.exactAlarmGranted
          ) {
            const alreadyPrompted = await settingsRepository.getFlag('exactAlarmPrompted');
            if (!alreadyPrompted && mounted) {
              setShowExactAlarmPrompt(true);
            }
          }
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAll]);

  // Refresh when app returns to foreground (e.g., after changing permissions or midnight rollover)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshAll();
      }
    });
    return () => sub.remove();
  }, [refreshAll]);

  // Handle notification taps & action buttons (Done / Taken / Snooze)
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      void (async () => {
        const result = await handleNotificationResponse(response);
        await refreshAll();
        if (result?.action === 'open') {
          router.push(`/reminders/${result.reminderId}`);
        }
      })();
    });
    return () => sub.remove();
  }, [refreshAll, router]);

  const triggerHaptic = useCallback(
    (type: 'light' | 'medium' | 'success' = 'light') => {
      if (!settings.hapticsEnabled) return;
      try {
        if (type === 'success') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (type === 'medium') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch {
        // Ignore on platforms without haptics
      }
    },
    [settings.hapticsEnabled]
  );

  const theme = useMemo<BelloraTheme>(() => {
    if (settings.themeMode === 'dark') return DARK_THEME;
    if (settings.themeMode === 'light') return LIGHT_THEME;
    return systemScheme === 'light' ? LIGHT_THEME : DARK_THEME;
  }, [settings.themeMode, systemScheme]);

  const refreshPermissions = useCallback(async () => {
    const perms = await getNotificationPermissionState();
    setPermissionState(perms);
    return perms;
  }, []);

  const askNotificationPermission = useCallback(async () => {
    const perms = await requestNotificationPermission();
    setPermissionState(perms);
    if (perms.granted) {
      await reconcileScheduledNotifications();
    }
    return perms;
  }, []);

  const dismissExactAlarmPrompt = useCallback(() => {
    setShowExactAlarmPrompt(false);
    void settingsRepository.setFlag('exactAlarmPrompted', true);
  }, []);

  const askExactAlarmPermission = useCallback(async () => {
    setShowExactAlarmPrompt(false);
    await settingsRepository.setFlag('exactAlarmPrompted', true);
    const granted = await requestExactAlarmPermission();
    await refreshPermissions();
    if (granted) {
      await reconcileScheduledNotifications();
    }
    return granted;
  }, [refreshPermissions]);

  const createReminder = useCallback(
    async (input: CreateReminderInput) => {
      const result = await reminderService.createReminder(input);
      triggerHaptic('success');
      await refreshAll();
      return result;
    },
    [refreshAll, triggerHaptic]
  );

  const updateReminder = useCallback(
    async (input: UpdateReminderInput) => {
      const result = await reminderService.updateReminder(input);
      triggerHaptic('success');
      await refreshAll();
      return result;
    },
    [refreshAll, triggerHaptic]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      await reminderService.deleteReminder(id);
      triggerHaptic('medium');
      await refreshAll();
    },
    [refreshAll, triggerHaptic]
  );

  const toggleReminder = useCallback(
    async (id: string, enabled: boolean) => {
      const result = await reminderService.toggleReminderEnabled(id, enabled);
      triggerHaptic('light');
      await refreshAll();
      return result;
    },
    [refreshAll, triggerHaptic]
  );

  const toggleOccurrenceComplete = useCallback(
    async (occ: TodayOccurrence) => {
      if (occ.status === 'completed') {
        await reminderService.markOccurrencePending(
          occ.reminder.id,
          occ.occurrenceDate,
          occ.occurrenceTime
        );
        triggerHaptic('light');
      } else {
        await reminderService.markOccurrenceCompleted(
          occ.reminder.id,
          occ.occurrenceDate,
          occ.occurrenceTime
        );
        triggerHaptic('success');
      }
      await refreshAll();
    },
    [refreshAll, triggerHaptic]
  );

  const snoozeOccurrence = useCallback(
    async (occ: TodayOccurrence, minutes?: number) => {
      const snoozedUntil = await reminderService.snoozeOccurrence(
        occ.reminder,
        occ.occurrenceDate,
        occ.occurrenceTime,
        minutes
      );
      triggerHaptic('medium');
      await refreshAll();
      return snoozedUntil;
    },
    [refreshAll, triggerHaptic]
  );

  const updateSetting = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      await settingsRepository.set(key, value);
      setSettings((prev) => ({ ...prev, [key]: value }));
      triggerHaptic('light');
    },
    [triggerHaptic]
  );

  const value = useMemo<BelloraContextValue>(
    () => ({
      isReady,
      theme,
      settings,
      reminders,
      todayOccurrences,
      permissionState,
      showExactAlarmPrompt,
      dismissExactAlarmPrompt,
      refreshAll,
      refreshPermissions,
      askNotificationPermission,
      askExactAlarmPermission,
      createReminder,
      updateReminder,
      deleteReminder,
      toggleReminder,
      toggleOccurrenceComplete,
      snoozeOccurrence,
      updateSetting,
      triggerHaptic,
    }),
    [
      isReady,
      theme,
      settings,
      reminders,
      todayOccurrences,
      permissionState,
      showExactAlarmPrompt,
      dismissExactAlarmPrompt,
      refreshAll,
      refreshPermissions,
      askNotificationPermission,
      askExactAlarmPermission,
      createReminder,
      updateReminder,
      deleteReminder,
      toggleReminder,
      toggleOccurrenceComplete,
      snoozeOccurrence,
      updateSetting,
      triggerHaptic,
    ]
  );

  return <BelloraContext.Provider value={value}>{children}</BelloraContext.Provider>;
}

export function useBellora(): BelloraContextValue {
  const ctx = useContext(BelloraContext);
  if (!ctx) {
    throw new Error('useBellora must be used inside BelloraProvider');
  }
  return ctx;
}

