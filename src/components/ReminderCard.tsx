import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BellOff, Check, Clock, Repeat } from 'lucide-react-native';
import { CATEGORY_MAP } from '../constants/categories';
import { useTheme } from '../hooks/useTheme';
import { TimeFormat, TodayOccurrence } from '../types/reminder';
import { formatShortRepeatLabel } from '../utils/recurrenceUtils';
import { formatTime } from '../utils/timeUtils';
import { CategoryIcon } from './CategoryIcon';
import { GlassCard } from './GlassCard';

interface ReminderCardProps {
  occurrence: TodayOccurrence;
  timeFormat: TimeFormat;
  index?: number;
  onPress: () => void;
  onToggleComplete: () => void;
  onSnooze: () => void;
}

export function ReminderCard({
  occurrence,
  timeFormat,
  index = 0,
  onPress,
  onToggleComplete,
  onSnooze,
}: ReminderCardProps) {
  const { theme } = useTheme();
  const { reminder, occurrenceTime, status } = occurrence;
  const isCompleted = status === 'completed';
  const isSnoozed = status === 'snoozed';

  const catMeta = CATEGORY_MAP[reminder.category] ?? CATEGORY_MAP.other;
  const accent = theme.isDark ? catMeta.colorDark : catMeta.colorLight;
  const repeatLabel = formatShortRepeatLabel(reminder);
  const subtitle =
    reminder.category === 'medicine'
      ? reminder.medicineInstructions || reminder.description
      : reminder.description;

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 45, 250)).duration(280)}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}
      >
        <GlassCard style={[styles.card, isCompleted && styles.completedCard]}>
          {/* Subtle category accent bar */}
          <View style={[styles.accentBar, { backgroundColor: accent }]} />

          <View style={styles.content}>
            <CategoryIcon category={reminder.category} size={18} boxSize={40} />

            <View style={styles.info}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.title,
                    {
                      color: isCompleted ? theme.mutedText : theme.primaryText,
                      textDecorationLine: isCompleted ? 'line-through' : 'none',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {reminder.title}
                </Text>
                {isSnoozed ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: 'rgba(255, 201, 120, 0.16)' },
                    ]}
                  >
                    <Text style={[styles.statusPillText, { color: theme.highlight }]}>
                      Snoozed
                    </Text>
                  </View>
                ) : null}
              </View>

              {subtitle ? (
                <Text
                  style={[styles.subtitle, { color: theme.secondaryText }]}
                  numberOfLines={1}
                >
                  {subtitle}
                </Text>
              ) : null}

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Clock size={12} color={theme.secondaryText} />
                  <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                    {formatTime(occurrenceTime, timeFormat)}
                  </Text>
                </View>

                {reminder.repeatType !== 'once' ? (
                  <View style={styles.metaItem}>
                    <Repeat size={12} color={theme.mutedText} />
                    <Text style={[styles.metaText, { color: theme.mutedText }]}>
                      {repeatLabel}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.actions}>
              {!isCompleted ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    onSnooze();
                  }}
                  hitSlop={8}
                  style={[styles.snoozeBtn, { backgroundColor: theme.inputBackground }]}
                  accessibilityLabel={`Snooze ${reminder.title}`}
                >
                  <BellOff size={15} color={theme.secondaryText} />
                </Pressable>
              ) : null}

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onToggleComplete();
                }}
                hitSlop={8}
                style={[
                  styles.checkBtn,
                  {
                    borderColor: isCompleted ? theme.secondaryAccent : theme.glassBorder,
                    backgroundColor: isCompleted
                      ? theme.secondaryAccent
                      : theme.inputBackground,
                  },
                ]}
                accessibilityLabel={
                  isCompleted
                    ? `Mark ${reminder.title} pending`
                    : reminder.category === 'medicine'
                    ? `Mark ${reminder.title} taken`
                    : `Mark ${reminder.title} done`
                }
              >
                {isCompleted ? <Check size={16} color="#FFFFFF" strokeWidth={2.8} /> : null}
              </Pressable>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 10,
  },
  completedCard: {
    opacity: 0.72,
  },
  accentBar: {
    width: 4,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  snoozeBtn: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtn: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

