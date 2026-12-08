import { useBellora } from '../context/BelloraContext';

export function useReminders() {
  const {
    reminders,
    todayOccurrences,
    createReminder,
    updateReminder,
    deleteReminder,
    toggleReminder,
    toggleOccurrenceComplete,
    snoozeOccurrence,
    refreshAll,
  } = useBellora();

  return {
    reminders,
    todayOccurrences,
    createReminder,
    updateReminder,
    deleteReminder,
    toggleReminder,
    toggleOccurrenceComplete,
    snoozeOccurrence,
    refreshAll,
  };
}

