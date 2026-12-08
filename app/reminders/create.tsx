import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  Check,
  Clock,
  Minus,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { CategorySelector } from '../../src/components/CategorySelector';
import { DatePickerModal } from '../../src/components/DatePickerModal';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassDialog } from '../../src/components/GlassDialog';
import { SoundSelector } from '../../src/components/SoundSelector';
import { TimePickerModal } from '../../src/components/TimePickerModal';
import { CATEGORY_MAP } from '../../src/constants/categories';
import { SOUND_MAP } from '../../src/constants/sounds';
import { useBellora } from '../../src/context/BelloraContext';
import { reminderService } from '../../src/services/reminderService';
import { stopSoundPreview } from '../../src/services/soundService';
import { ReminderCategory, RepeatType, SoundId } from '../../src/types/reminder';
import {
  formatShortDate,
  getExpoWeekday,
  MONTH_NAMES,
  parseLocalDateKey,
  toLocalDateKey,
  WEEKDAYS,
} from '../../src/utils/dateUtils';
import {
  formatTime,
  getNextSensibleTime,
  sortTimesAscending,
} from '../../src/utils/timeUtils';

const REPEAT_OPTIONS: Array<{ id: RepeatType; label: string }> = [
  { id: 'once', label: 'One-Time' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'every_n_days', label: 'Custom' },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TactilePressableProps {
  onPress: () => void;
  disabled?: boolean;
  scaleTo?: number;
  style?: any;
  children: React.ReactNode;
}

function TactilePressable({
  onPress,
  disabled = false,
  scaleTo = 0.96,
  style,
  children,
}: TactilePressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (!disabled) {
          scale.value = withSpring(scaleTo, { damping: 26, stiffness: 360 });
        }
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 26, stiffness: 360 });
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

export default function CreateReminderScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const {
    theme,
    settings,
    permissionState,
    askNotificationPermission,
    createReminder,
    updateReminder,
  } = useBellora();
  const router = useRouter();

  const todayKey = toLocalDateKey(new Date());
  const defaultTime = getNextSensibleTime();

  const [category, setCategory] = useState<ReminderCategory>('medicine');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [medicineInstructions, setMedicineInstructions] = useState('');
  const [repeatType, setRepeatType] = useState<RepeatType>('daily');
  const [times, setTimes] = useState<string[]>([defaultTime]);
  const [startDate, setStartDate] = useState(todayKey);
  const [hasEndDate, setHasEndDate] = useState(false);
  const [endDate, setEndDate] = useState(todayKey);
  const [weekdays, setWeekdays] = useState<number[]>([
    getExpoWeekday(new Date()),
  ]);
  const [monthlyDay, setMonthlyDay] = useState<number>(new Date().getDate());
  const [yearlyMonth, setYearlyMonth] = useState<number>(
    new Date().getMonth() + 1
  );
  const [yearlyDay, setYearlyDay] = useState<number>(new Date().getDate());
  const [intervalDays, setIntervalDays] = useState<number>(2);
  const [soundId, setSoundId] = useState<SoundId>(settings.defaultSound);
  const [showSoundList, setShowSoundList] = useState(false);

  const [timePickerIndex, setTimePickerIndex] = useState<number | null>(null);
  const [datePickerTarget, setDatePickerTarget] = useState<
    'start' | 'end' | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [dialogState, setDialogState] = useState<{
    title: string;
    message: string;
    onDismiss?: () => void;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const existing = await reminderService.getReminderById(id);
      if (!existing) return;
      setCategory(existing.category);
      setTitle(existing.title);
      setNote(existing.description ?? '');
      setMedicineInstructions(existing.medicineInstructions ?? '');
      setRepeatType(existing.repeatType);
      setTimes(existing.times.length > 0 ? existing.times : [defaultTime]);
      setStartDate(existing.startDate);
      if (existing.endDate) {
        setHasEndDate(true);
        setEndDate(existing.endDate);
      }
      if (existing.weekdays.length > 0) setWeekdays(existing.weekdays);
      if (existing.monthlyDay !== null) setMonthlyDay(existing.monthlyDay);
      if (existing.yearlyMonth !== null) setYearlyMonth(existing.yearlyMonth);
      if (existing.yearlyDay !== null) setYearlyDay(existing.yearlyDay);
      if (existing.intervalDays !== null) setIntervalDays(existing.intervalDays);
      setSoundId(existing.soundId);
    })();
  }, [id, defaultTime]);

  useEffect(() => {
    return () => {
      void stopSoundPreview();
    };
  }, []);

  const handleCategoryChange = (cat: ReminderCategory) => {
    setCategory(cat);
    if (!isEditing) {
      const meta = CATEGORY_MAP[cat];
      setRepeatType(meta.defaultRepeat);
    }
  };

  const handleAddTimeSlot = () => {
    const last = times[times.length - 1] ?? '08:00';
    const [h, m] = last.split(':').map(Number);
    const nextH = ((h || 8) + 4) % 24;
    const candidate = `${String(nextH).padStart(2, '0')}:${String(
      m || 0
    ).padStart(2, '0')}`;
    const updated = sortTimesAscending(Array.from(new Set([...times, candidate])));
    setTimes(updated);
  };

  const handleRemoveTimeSlot = (idx: number) => {
    if (times.length <= 1) return;
    setTimes((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleWeekday = (dayVal: number) => {
    setWeekdays((prev) => {
      if (prev.includes(dayVal)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayVal) : prev;
      }
      return [...prev, dayVal].sort((a, b) => a - b);
    });
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setDialogState({
        title: 'Title Required',
        message: 'Please enter a title for your reminder.',
      });
      return;
    }

    setSaving(true);
    try {
      if (!permissionState.granted && permissionState.canAskAgain) {
        await askNotificationPermission();
      }

      const payload = {
        title: cleanTitle,
        category,
        description: note.trim() || null,
        medicineInstructions:
          category === 'medicine' ? medicineInstructions.trim() || null : null,
        repeatType,
        times: sortTimesAscending(times),
        startDate,
        endDate: hasEndDate ? endDate : null,
        weekdays: repeatType === 'weekly' ? weekdays : [],
        monthlyDay: repeatType === 'monthly' ? monthlyDay : null,
        yearlyMonth: repeatType === 'yearly' ? yearlyMonth : null,
        yearlyDay: repeatType === 'yearly' ? yearlyDay : null,
        intervalDays: repeatType === 'every_n_days' ? intervalDays : null,
        soundId,
        enabled: true,
      };

      const result =
        isEditing && id
          ? await updateReminder({ id, ...payload })
          : await createReminder(payload);

      if (result?.scheduleResult.errorMessage) {
        setDialogState({
          title: 'Saved with Notice',
          message: `Reminder saved, but notification scheduling reported: ${result.scheduleResult.errorMessage}`,
          onDismiss: () => router.back(),
        });
        return;
      }

      router.back();
    } finally {
      setSaving(false);
    }
  };

  const catMeta = CATEGORY_MAP[category];
  const supportsMultiTime = category === 'medicine' || repeatType === 'daily';

  const specularColors: [string, string] = theme.isDark
    ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.01)']
    : ['rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0.08)'];

  const chipIdleBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : 'rgba(255, 255, 255, 0.52)';

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[theme.gradientTop, theme.gradientBottom]}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient Glass Refraction Orbs */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[
            styles.ambientOrbTop,
            {
              backgroundColor: theme.primaryAccent,
              opacity: theme.isDark ? 0.17 : 0.13,
            },
          ]}
        />
        <View
          style={[
            styles.ambientOrbBottom,
            {
              backgroundColor: theme.secondaryAccent,
              opacity: theme.isDark ? 0.14 : 0.11,
            },
          ]}
        />
      </View>

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Top Bar */}
          <Animated.View
            entering={FadeInDown.duration(240)}
            style={styles.topBar}
          >
            <TactilePressable
              onPress={() => router.back()}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: chipIdleBg,
                  borderColor: theme.glassBorder,
                },
              ]}
            >
              <X size={20} color={theme.primaryText} />
            </TactilePressable>

            <Text style={[styles.topTitle, { color: theme.primaryText }]}>
              {isEditing ? 'Edit Reminder' : 'New Reminder'}
            </Text>

            <TactilePressable
              onPress={() => void handleSave()}
              disabled={saving}
              style={[
                styles.savePill,
                {
                  backgroundColor: theme.primaryAccent,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.savePillText}>
                {saving ? 'Saving' : 'Save'}
              </Text>
            </TactilePressable>
          </Animated.View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Step 1: Category */}
            <Animated.View
              entering={FadeInDown.delay(50).duration(240)}
            >
              <Text style={[styles.stepLabel, { color: theme.secondaryText }]}>
                1. Category
              </Text>
              <CategorySelector
                selected={category}
                onSelect={handleCategoryChange}
              />
            </Animated.View>

            {/* Step 2: Title & Optional Note / Dosage */}
            <Animated.View
              entering={FadeInDown.delay(100).duration(240)}
              layout={LinearTransition.duration(200)}
            >
              <Text style={[styles.stepLabel, { color: theme.secondaryText }]}>
                2.{' '}
                {category === 'medicine'
                  ? 'Medicine Details'
                  : 'Reminder Title'}
              </Text>
              <GlassCard
                useBlur
                style={[
                  styles.inputCard,
                  styles.glassClip,
                  { borderColor: theme.glassBorder },
                ]}
              >
                <LinearGradient
                  colors={specularColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder={catMeta.placeholderTitle}
                  placeholderTextColor={theme.mutedText}
                  style={[styles.titleInput, { color: theme.primaryText }]}
                  autoFocus={!isEditing}
                />
                <View
                  style={[styles.hairline, { backgroundColor: theme.glassBorder }]}
                />
                {category === 'medicine' ? (
                  <TextInput
                    key="med-note"
                    value={medicineInstructions}
                    onChangeText={setMedicineInstructions}
                    placeholder="Optional dosage or note (e.g., 1 tablet after food)"
                    placeholderTextColor={theme.mutedText}
                    style={[styles.noteInput, { color: theme.secondaryText }]}
                  />
                ) : (
                  <TextInput
                    key="general-note"
                    value={note}
                    onChangeText={setNote}
                    placeholder="Optional short note"
                    placeholderTextColor={theme.mutedText}
                    style={[styles.noteInput, { color: theme.secondaryText }]}
                  />
                )}
              </GlassCard>
            </Animated.View>

            {/* Step 3: Schedule */}
            <Animated.View
              entering={FadeInDown.delay(150).duration(240)}
              layout={LinearTransition.duration(200)}
            >
              <Text style={[styles.stepLabel, { color: theme.secondaryText }]}>
                3. Schedule
              </Text>
              <GlassCard
                useBlur
                style={[
                  styles.scheduleCard,
                  styles.glassClip,
                  { borderColor: theme.glassBorder },
                ]}
              >
                <LinearGradient
                  colors={specularColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />

                {/* Repeat Frequency Chips */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.repeatRow}
                >
                  {REPEAT_OPTIONS.map((opt) => {
                    const active = repeatType === opt.id;
                    return (
                      <TactilePressable
                        key={opt.id}
                        onPress={() => setRepeatType(opt.id)}
                        style={[
                          styles.repeatChip,
                          {
                            backgroundColor: active
                              ? theme.primaryAccent
                              : chipIdleBg,
                            borderColor: active
                              ? theme.primaryAccent
                              : theme.glassBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.repeatChipText,
                            { color: active ? '#FFFFFF' : theme.secondaryText },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TactilePressable>
                    );
                  })}
                </ScrollView>

                {/* Time Slots */}
                <Animated.View
                  layout={LinearTransition.duration(200)}
                  style={styles.subBlock}
                >
                  <Text style={[styles.subLabel, { color: theme.secondaryText }]}>
                    {times.length > 1 ? 'Reminder Times' : 'Reminder Time'}
                  </Text>
                  <View style={styles.timesWrap}>
                    {times.map((t, idx) => (
                      <Animated.View
                        key={`${t}_${idx}`}
                        entering={FadeIn.duration(220)}
                        exiting={FadeOut.duration(150)}
                        layout={LinearTransition.duration(200)}
                        style={[
                          styles.timePill,
                          {
                            backgroundColor: chipIdleBg,
                            borderColor: theme.glassBorder,
                          },
                        ]}
                      >
                        <Pressable
                          onPress={() => setTimePickerIndex(idx)}
                          style={styles.timePillPress}
                        >
                          <Clock size={15} color={theme.primaryAccent} />
                          <Text
                            style={[
                              styles.timePillText,
                              { color: theme.primaryText },
                            ]}
                          >
                            {formatTime(t, settings.timeFormat)}
                          </Text>
                        </Pressable>
                        {supportsMultiTime && times.length > 1 ? (
                          <Pressable
                            onPress={() => handleRemoveTimeSlot(idx)}
                            hitSlop={6}
                            accessibilityLabel="Remove time slot"
                          >
                            <Trash2 size={14} color={theme.danger} />
                          </Pressable>
                        ) : null}
                      </Animated.View>
                    ))}

                    {supportsMultiTime ? (
                      <TactilePressable
                        onPress={handleAddTimeSlot}
                        style={[
                          styles.addTimeBtn,
                          {
                            borderColor: theme.primaryAccent,
                            backgroundColor: theme.isDark
                              ? 'rgba(167, 139, 250, 0.08)'
                              : 'rgba(121, 101, 216, 0.06)',
                          },
                        ]}
                      >
                        <Plus size={15} color={theme.primaryAccent} />
                        <Text
                          style={[
                            styles.addTimeText,
                            { color: theme.primaryAccent },
                          ]}
                        >
                          Add time
                        </Text>
                      </TactilePressable>
                    ) : null}
                  </View>
                </Animated.View>

                {/* Weekly Weekday Selector */}
                {repeatType === 'weekly' ? (
                  <Animated.View
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(150)}
                    layout={LinearTransition.duration(200)}
                    style={styles.subBlock}
                  >
                    <Text style={[styles.subLabel, { color: theme.secondaryText }]}>
                      Repeat on
                    </Text>
                    <View style={styles.weekdaysRow}>
                      {WEEKDAYS.map((wd) => {
                        const active = weekdays.includes(wd.value);
                        return (
                          <TactilePressable
                            key={wd.value}
                            onPress={() => toggleWeekday(wd.value)}
                            style={[
                              styles.weekdayBtn,
                              {
                                backgroundColor: active
                                  ? theme.primaryAccent
                                  : chipIdleBg,
                                borderColor: active
                                  ? theme.primaryAccent
                                  : theme.glassBorder,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.weekdayText,
                                {
                                  color: active
                                    ? '#FFFFFF'
                                    : theme.secondaryText,
                                },
                              ]}
                            >
                              {wd.short}
                            </Text>
                          </TactilePressable>
                        );
                      })}
                    </View>
                  </Animated.View>
                ) : null}

                {/* Monthly Day Selector */}
                {repeatType === 'monthly' ? (
                  <Animated.View
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(150)}
                    layout={LinearTransition.duration(200)}
                    style={styles.subBlock}
                  >
                    <View style={styles.inlineBetween}>
                      <Text
                        style={[styles.subLabel, { color: theme.secondaryText }]}
                      >
                        Day of Month
                      </Text>
                      <TactilePressable
                        onPress={() =>
                          setMonthlyDay((d) =>
                            d === -1
                              ? parseLocalDateKey(startDate).getDate()
                              : -1
                          )
                        }
                        style={[
                          styles.lastDayPill,
                          {
                            backgroundColor:
                              monthlyDay === -1
                                ? theme.primaryAccent
                                : chipIdleBg,
                            borderColor:
                              monthlyDay === -1
                                ? theme.primaryAccent
                                : theme.glassBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.lastDayText,
                            {
                              color:
                                monthlyDay === -1
                                  ? '#FFFFFF'
                                  : theme.secondaryText,
                            },
                          ]}
                        >
                          Last day of month
                        </Text>
                      </TactilePressable>
                    </View>

                    {monthlyDay !== -1 ? (
                      <View style={styles.stepperRow}>
                        <TactilePressable
                          onPress={() => setMonthlyDay((d) => Math.max(1, d - 1))}
                          style={[
                            styles.stepBtn,
                            {
                              backgroundColor: chipIdleBg,
                              borderColor: theme.glassBorder,
                            },
                          ]}
                        >
                          <Minus size={16} color={theme.primaryText} />
                        </TactilePressable>
                        <Animated.Text
                          key={`m-${monthlyDay}`}
                          entering={FadeIn.duration(160)}
                          style={[
                            styles.stepValue,
                            { color: theme.primaryText },
                          ]}
                        >
                          Day {monthlyDay}
                        </Animated.Text>
                        <TactilePressable
                          onPress={() =>
                            setMonthlyDay((d) => Math.min(31, d + 1))
                          }
                          style={[
                            styles.stepBtn,
                            {
                              backgroundColor: chipIdleBg,
                              borderColor: theme.glassBorder,
                            },
                          ]}
                        >
                          <Plus size={16} color={theme.primaryText} />
                        </TactilePressable>
                      </View>
                    ) : null}
                  </Animated.View>
                ) : null}

                {/* Yearly Month & Day Selector */}
                {repeatType === 'yearly' ? (
                  <Animated.View
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(150)}
                    layout={LinearTransition.duration(200)}
                    style={styles.subBlock}
                  >
                    <Text style={[styles.subLabel, { color: theme.secondaryText }]}>
                      Yearly Date
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.monthChips}
                    >
                      {MONTH_NAMES.map((mName, idx) => {
                        const mNum = idx + 1;
                        const active = yearlyMonth === mNum;
                        return (
                          <TactilePressable
                            key={mName}
                            onPress={() => setYearlyMonth(mNum)}
                            style={[
                              styles.repeatChip,
                              {
                                backgroundColor: active
                                  ? theme.primaryAccent
                                  : chipIdleBg,
                                borderColor: active
                                  ? theme.primaryAccent
                                  : theme.glassBorder,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.repeatChipText,
                                {
                                  color: active
                                    ? '#FFFFFF'
                                    : theme.secondaryText,
                                },
                              ]}
                            >
                              {mName.slice(0, 3)}
                            </Text>
                          </TactilePressable>
                        );
                      })}
                    </ScrollView>
                    <View style={styles.stepperRow}>
                      <TactilePressable
                        onPress={() => setYearlyDay((d) => Math.max(1, d - 1))}
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: chipIdleBg,
                            borderColor: theme.glassBorder,
                          },
                        ]}
                      >
                        <Minus size={16} color={theme.primaryText} />
                      </TactilePressable>
                      <Animated.Text
                        key={`y-${yearlyMonth}-${yearlyDay}`}
                        entering={FadeIn.duration(160)}
                        style={[
                          styles.stepValue,
                          { color: theme.primaryText },
                        ]}
                      >
                        {MONTH_NAMES[yearlyMonth - 1]} {yearlyDay}
                      </Animated.Text>
                      <TactilePressable
                        onPress={() => setYearlyDay((d) => Math.min(31, d + 1))}
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: chipIdleBg,
                            borderColor: theme.glassBorder,
                          },
                        ]}
                      >
                        <Plus size={16} color={theme.primaryText} />
                      </TactilePressable>
                    </View>
                  </Animated.View>
                ) : null}

                {/* Custom Every N Days */}
                {repeatType === 'every_n_days' ? (
                  <Animated.View
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(150)}
                    layout={LinearTransition.duration(200)}
                    style={styles.subBlock}
                  >
                    <Text style={[styles.subLabel, { color: theme.secondaryText }]}>
                      Repeat Interval
                    </Text>
                    <View style={styles.stepperRow}>
                      <TactilePressable
                        onPress={() =>
                          setIntervalDays((n) => Math.max(2, n - 1))
                        }
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: chipIdleBg,
                            borderColor: theme.glassBorder,
                          },
                        ]}
                      >
                        <Minus size={16} color={theme.primaryText} />
                      </TactilePressable>
                      <Animated.Text
                        key={`n-${intervalDays}`}
                        entering={FadeIn.duration(160)}
                        style={[
                          styles.stepValue,
                          { color: theme.primaryText },
                        ]}
                      >
                        Every {intervalDays} days
                      </Animated.Text>
                      <TactilePressable
                        onPress={() =>
                          setIntervalDays((n) => Math.min(90, n + 1))
                        }
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: chipIdleBg,
                            borderColor: theme.glassBorder,
                          },
                        ]}
                      >
                        <Plus size={16} color={theme.primaryText} />
                      </TactilePressable>
                    </View>
                  </Animated.View>
                ) : null}

                {/* Start Date (and optional End Date for recurring/medicine) */}
                {repeatType !== 'yearly' ? (
                  <Animated.View
                    layout={LinearTransition.duration(200)}
                    style={styles.subBlock}
                  >
                    <TactilePressable
                      onPress={() => setDatePickerTarget('start')}
                      scaleTo={0.985}
                      style={[
                        styles.dateRow,
                        {
                          backgroundColor: chipIdleBg,
                          borderColor: theme.glassBorder,
                        },
                      ]}
                    >
                      <Calendar size={16} color={theme.primaryAccent} />
                      <Text
                        style={[styles.dateLabel, { color: theme.secondaryText }]}
                      >
                        {repeatType === 'once' ? 'Date' : 'Start Date'}
                      </Text>
                      <Text style={[styles.dateVal, { color: theme.primaryText }]}>
                        {formatShortDate(startDate)}
                      </Text>
                    </TactilePressable>

                    {repeatType !== 'once' ? (
                      <View style={styles.endDateToggleRow}>
                        <Text
                          style={[
                            styles.dateLabel,
                            { color: theme.secondaryText },
                          ]}
                        >
                          Set End Date
                        </Text>
                        <Switch
                          value={hasEndDate}
                          onValueChange={setHasEndDate}
                          trackColor={{
                            false: theme.inputBackground,
                            true: theme.primaryAccent,
                          }}
                          thumbColor="#FFFFFF"
                        />
                      </View>
                    ) : null}

                    {repeatType !== 'once' && hasEndDate ? (
                      <Animated.View
                        entering={FadeIn.duration(200)}
                        exiting={FadeOut.duration(150)}
                      >
                        <TactilePressable
                          onPress={() => setDatePickerTarget('end')}
                          scaleTo={0.985}
                          style={[
                            styles.dateRow,
                            {
                              backgroundColor: chipIdleBg,
                              borderColor: theme.glassBorder,
                            },
                          ]}
                        >
                          <Calendar size={16} color={theme.secondaryAccent} />
                          <Text
                            style={[
                              styles.dateLabel,
                              { color: theme.secondaryText },
                            ]}
                          >
                            End Date
                          </Text>
                          <Text
                            style={[styles.dateVal, { color: theme.primaryText }]}
                          >
                            {formatShortDate(endDate)}
                          </Text>
                        </TactilePressable>
                      </Animated.View>
                    ) : null}
                  </Animated.View>
                ) : null}
              </GlassCard>
            </Animated.View>

            {/* Step 4: Notification Sound */}
            <Animated.View
              entering={FadeInDown.delay(200).duration(240)}
              layout={LinearTransition.duration(200)}
            >
              <Text style={[styles.stepLabel, { color: theme.secondaryText }]}>
                4. Notification Sound
              </Text>
              <GlassCard
                useBlur
                style={[
                  styles.soundHeaderCard,
                  styles.glassClip,
                  { borderColor: theme.glassBorder },
                ]}
              >
                <LinearGradient
                  colors={specularColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <TactilePressable
                  onPress={() => setShowSoundList((s) => !s)}
                  scaleTo={0.985}
                  style={styles.soundToggleRow}
                >
                  <View style={styles.soundLeft}>
                    <View
                      style={[
                        styles.soundIconBadge,
                        { backgroundColor: chipIdleBg },
                      ]}
                    >
                      <Volume2 size={18} color={theme.primaryAccent} />
                    </View>
                    <View>
                      <Text
                        style={[styles.soundTitle, { color: theme.primaryText }]}
                      >
                        {SOUND_MAP[soundId]?.label ?? 'Default'}
                      </Text>
                      <Text
                        style={[styles.soundSub, { color: theme.secondaryText }]}
                      >
                        Tap to change or preview sound
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.changeLink, { color: theme.primaryAccent }]}>
                    {showSoundList ? 'Done' : 'Change'}
                  </Text>
                </TactilePressable>

                {showSoundList ? (
                  <Animated.View
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(150)}
                    style={{ marginTop: 12 }}
                  >
                    <SoundSelector selected={soundId} onSelect={setSoundId} />
                  </Animated.View>
                ) : null}
              </GlassCard>
            </Animated.View>

            {/* Step 5: Save CTA */}
            <Animated.View
              entering={FadeInDown.delay(250).duration(240)}
              layout={LinearTransition.duration(200)}
            >
              <TactilePressable
                onPress={() => void handleSave()}
                disabled={saving}
                scaleTo={0.98}
                style={[
                  styles.bigSaveBtn,
                  {
                    backgroundColor: theme.primaryAccent,
                    opacity: saving ? 0.65 : 1,
                  },
                ]}
              >
                <Check size={19} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={styles.bigSaveText}>
                  {isEditing ? 'Save Changes' : 'Save Reminder'}
                </Text>
              </TactilePressable>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <TimePickerModal
        visible={timePickerIndex !== null}
        initialTime={
          timePickerIndex !== null
            ? times[timePickerIndex] ?? defaultTime
            : defaultTime
        }
        timeFormat={settings.timeFormat}
        onClose={() => setTimePickerIndex(null)}
        onConfirm={(newTime) => {
          if (timePickerIndex === null) return;
          setTimes((prev) => {
            const copy = [...prev];
            copy[timePickerIndex] = newTime;
            return sortTimesAscending(Array.from(new Set(copy)));
          });
        }}
      />

      <DatePickerModal
        visible={datePickerTarget !== null}
        initialDateKey={datePickerTarget === 'end' ? endDate : startDate}
        title={datePickerTarget === 'end' ? 'Select End Date' : 'Select Date'}
        onClose={() => setDatePickerTarget(null)}
        onConfirm={(key) => {
          if (datePickerTarget === 'end') {
            setEndDate(key < startDate ? startDate : key);
          } else {
            setStartDate(key);
            if (hasEndDate && endDate < key) {
              setEndDate(key);
            }
          }
        }}
      />

      <GlassDialog
        visible={dialogState !== null}
        title={dialogState?.title ?? ''}
        message={dialogState?.message ?? ''}
        tone="warning"
        onClose={() => {
          const cb = dialogState?.onDismiss;
          setDialogState(null);
          cb?.();
        }}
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
  ambientOrbTop: {
    position: 'absolute',
    top: -50,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: 80,
    left: -70,
    width: 230,
    height: 230,
    borderRadius: 115,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
  },
  savePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
  },
  savePillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  stepLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 20,
    marginBottom: 10,
  },
  glassClip: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  inputCard: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  titleInput: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
    paddingVertical: 12,
  },
  hairline: {
    height: 1,
  },
  noteInput: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    paddingVertical: 12,
  },
  scheduleCard: {
    padding: 16,
    gap: 16,
  },
  repeatRow: {
    gap: 8,
  },
  repeatChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  repeatChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  subBlock: {
    gap: 10,
  },
  subLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  timesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  timePillPress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timePillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  addTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addTimeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13.5,
  },
  weekdaysRow: {
    flexDirection: 'row',
    gap: 6,
  },
  weekdayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  inlineBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lastDayPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  lastDayText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepBtn: {
    width: 44,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  monthChips: {
    gap: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  dateLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13.5,
    flex: 1,
  },
  dateVal: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  endDateToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  soundHeaderCard: {
    padding: 16,
  },
  soundToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  soundLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  soundIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  soundSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  changeLink: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
  },
  bigSaveBtn: {
    marginTop: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
  },
  bigSaveText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
});