import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Repeat,
  Trash2,
  Volume2,
} from 'lucide-react-native';
import { CategoryIcon } from '../../src/components/CategoryIcon';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassDialog } from '../../src/components/GlassDialog';
import { CATEGORY_MAP } from '../../src/constants/categories';
import { SOUND_MAP } from '../../src/constants/sounds';
import { useBellora } from '../../src/context/BelloraContext';
import { reminderRepository } from '../../src/database/reminderRepository';
import { Reminder, ReminderHistoryEntry } from '../../src/types/reminder';
import { formatShortDate, toLocalDateKey } from '../../src/utils/dateUtils';
import {
  formatRepeatSummary,
  getNextOccurrenceDateTime,
} from '../../src/utils/recurrenceUtils';
import { formatTime, toTimeString } from '../../src/utils/timeUtils';

export default function ReminderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, settings, reminders, toggleReminder, deleteReminder } = useBellora();
  const router = useRouter();

  const [history, setHistory] = useState<ReminderHistoryEntry[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const reminder: Reminder | undefined = reminders.find((r) => r.id === id);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const entries = await reminderRepository.getHistoryForReminder(id, 20);
      setHistory(entries);
    })();
  }, [id, reminders]);

  if (!reminder) {
    return (
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={styles.center}>
          <Text style={[styles.notFound, { color: theme.secondaryText }]}>
            Reminder not found.
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backPill, { backgroundColor: theme.primaryAccent }]}
          >
            <Text style={styles.backPillText}>Go Back</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    );
  }

  const catMeta = CATEGORY_MAP[reminder.category] ?? CATEGORY_MAP.other;
  const soundMeta = SOUND_MAP[reminder.soundId] ?? SOUND_MAP.default;
  const nextDt = reminder.enabled ? getNextOccurrenceDateTime(reminder) : null;

  const handleDelete = () => {
    setDeleteDialogOpen(true);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[theme.gradientTop, theme.gradientBottom]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: theme.inputBackground }]}
            accessibilityLabel="Back"
          >
            <ArrowLeft size={20} color={theme.primaryText} />
          </Pressable>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => router.push(`/reminders/create?id=${reminder.id}`)}
              style={[styles.iconBtn, { backgroundColor: theme.inputBackground }]}
              accessibilityLabel="Edit reminder"
            >
              <Edit3 size={18} color={theme.primaryText} />
            </Pressable>
            <Pressable
              onPress={handleDelete}
              style={[styles.iconBtn, { backgroundColor: theme.inputBackground }]}
              accessibilityLabel="Delete reminder"
            >
              <Trash2 size={18} color={theme.danger} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Summary */}
          <GlassCard useBlur style={styles.heroCard}>
            <View style={styles.heroTop}>
              <CategoryIcon category={reminder.category} size={22} boxSize={48} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.catLabel, { color: theme.secondaryText }]}>
                  {catMeta.label}
                </Text>
                <Text style={[styles.heroTitle, { color: theme.primaryText }]}>
                  {reminder.title}
                </Text>
              </View>
              <Switch
                value={reminder.enabled}
                onValueChange={(val) => void toggleReminder(reminder.id, val)}
                trackColor={{
                  false: theme.inputBackground,
                  true: theme.primaryAccent,
                }}
                thumbColor="#FFFFFF"
              />
            </View>

            {reminder.medicineInstructions || reminder.description ? (
              <Text style={[styles.heroNote, { color: theme.secondaryText }]}>
                {reminder.medicineInstructions ?? reminder.description}
              </Text>
            ) : null}
          </GlassCard>

          {/* Details Card */}
          <GlassCard style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Repeat size={17} color={theme.primaryAccent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                  Schedule
                </Text>
                <Text style={[styles.detailValue, { color: theme.primaryText }]}>
                  {formatRepeatSummary(reminder, settings.timeFormat)}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.glassBorder }]} />

            <View style={styles.detailRow}>
              <Clock size={17} color={theme.secondaryAccent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                  Next Scheduled
                </Text>
                <Text style={[styles.detailValue, { color: theme.primaryText }]}>
                  {nextDt
                    ? `${formatShortDate(toLocalDateKey(nextDt))} at ${formatTime(
                        toTimeString(nextDt.getHours(), nextDt.getMinutes()),
                        settings.timeFormat
                      )}`
                    : reminder.enabled
                    ? 'No upcoming occurrence'
                    : 'Paused'}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.glassBorder }]} />

            <View style={styles.detailRow}>
              <Calendar size={17} color={theme.highlight} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                  Date Range
                </Text>
                <Text style={[styles.detailValue, { color: theme.primaryText }]}>
                  {reminder.endDate
                    ? `${formatShortDate(reminder.startDate)} → ${formatShortDate(
                        reminder.endDate
                      )}`
                    : `Starts ${formatShortDate(reminder.startDate)}`}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.glassBorder }]} />

            <View style={styles.detailRow}>
              <Volume2 size={17} color={theme.primaryAccent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                  Notification Sound
                </Text>
                <Text style={[styles.detailValue, { color: theme.primaryText }]}>
                  {soundMeta.label}
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* Recent History */}
          <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>
            Recent Activity
          </Text>
          {history.length === 0 ? (
            <GlassCard style={styles.emptyHistory}>
              <Text style={[styles.emptyHistoryText, { color: theme.secondaryText }]}>
                No completion or snooze activity recorded yet.
              </Text>
            </GlassCard>
          ) : (
            <GlassCard style={styles.historyCard}>
              {history.map((entry, idx) => (
                <View key={entry.id}>
                  {idx > 0 ? (
                    <View
                      style={[styles.divider, { backgroundColor: theme.glassBorder }]}
                    />
                  ) : null}
                  <View style={styles.historyRow}>
                    <CheckCircle2
                      size={16}
                      color={
                        entry.status === 'completed'
                          ? theme.secondaryAccent
                          : theme.highlight
                      }
                    />
                    <Text style={[styles.historyStatus, { color: theme.primaryText }]}>
                      {entry.status === 'completed'
                        ? reminder.category === 'medicine'
                          ? 'Taken'
                          : 'Completed'
                        : 'Snoozed'}
                    </Text>
                    <Text style={[styles.historyTime, { color: theme.secondaryText }]}>
                      {formatShortDate(entry.occurrenceDate)} ·{' '}
                      {formatTime(entry.occurrenceTime, settings.timeFormat)}
                    </Text>
                  </View>
                </View>
              ))}
            </GlassCard>
          )}
        </ScrollView>
      </SafeAreaView>

      <GlassDialog
        visible={deleteDialogOpen}
        title="Delete Reminder"
        message={`Are you sure you want to delete "${reminder.title}"? All scheduled notifications for it will be cancelled.`}
        tone="danger"
        onClose={() => setDeleteDialogOpen(false)}
        actions={[
          { label: 'Cancel', variant: 'cancel' },
          {
            label: 'Delete',
            variant: 'destructive',
            onPress: () => {
              void (async () => {
                await deleteReminder(reminder.id);
                router.back();
              })();
            },
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  notFound: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
  },
  backPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
  },
  backPillText: {
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  topActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heroCard: {
    padding: 18,
    marginBottom: 16,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  catLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    marginBottom: 2,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 21,
  },
  heroNote: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  detailsCard: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 22,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  detailLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginBottom: 2,
  },
  detailValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
  },
  divider: {
    height: 1,
  },
  sectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  emptyHistory: {
    padding: 16,
    alignItems: 'center',
  },
  emptyHistoryText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
  },
  historyCard: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  historyStatus: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    flex: 1,
  },
  historyTime: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
  },
});

