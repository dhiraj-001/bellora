import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing, CheckCircle2, Clock, Sparkles } from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { BelloraLogo } from '../../src/components/BelloraLogo';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { GlassCard } from '../../src/components/GlassCard';
import { ReminderCard } from '../../src/components/ReminderCard';
import { SNOOZE_OPTIONS } from '../../src/constants/sounds';
import { useBellora } from '../../src/context/BelloraContext';
import { TodayOccurrence } from '../../src/types/reminder';
import { formatReadableDate } from '../../src/utils/dateUtils';
import { formatTime, getGreeting } from '../../src/utils/timeUtils';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TactilePressableProps {
  onPress: () => void;
  style?: any;
  children: React.ReactNode;
}

function TactilePressable({ onPress, style, children }: TactilePressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 26, stiffness: 360 });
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

export default function TodayScreen() {
  const {
    theme,
    settings,
    todayOccurrences,
    permissionState,
    askNotificationPermission,
    toggleOccurrenceComplete,
    snoozeOccurrence,
  } = useBellora();
  const router = useRouter();

  const [snoozeTarget, setSnoozeTarget] = useState<TodayOccurrence | null>(null);

  const now = new Date();
  const greeting = getGreeting(now);
  const readableDate = formatReadableDate(now);

  const upcoming = useMemo(
    () => todayOccurrences.filter((o) => o.status !== 'completed'),
    [todayOccurrences]
  );
  const completed = useMemo(
    () => todayOccurrences.filter((o) => o.status === 'completed'),
    [todayOccurrences]
  );

  const nextUpcoming = useMemo(() => {
    const nowMs = Date.now();
    return (
      upcoming.find((o) => o.scheduledDateTime.getTime() >= nowMs) ??
      upcoming[0] ??
      null
    );
  }, [upcoming]);

  const specularColors: [string, string] = theme.isDark
    ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.01)']
    : ['rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0.08)'];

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
              opacity: theme.isDark ? 0.18 : 0.14,
            },
          ]}
        />
        <View
          style={[
            styles.ambientOrbMid,
            {
              backgroundColor: theme.secondaryAccent,
              opacity: theme.isDark ? 0.14 : 0.12,
            },
          ]}
        />
      </View>

      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Animated.View
            entering={FadeInDown.duration(240)}
            style={styles.header}
          >
            <View>
              <Text style={[styles.dateText, { color: theme.secondaryText }]}>
                {readableDate}
              </Text>
              <Text style={[styles.greetingText, { color: theme.primaryText }]}>
                {greeting}
              </Text>
            </View>
            <BelloraLogo size={40} />
          </Animated.View>

          {/* Subtle Permission Banner (Glass + Tactile Press) */}
          {!permissionState.granted ? (
            <Animated.View
              entering={FadeInDown.delay(70).duration(240)}
              exiting={FadeOut.duration(250)}
              layout={LinearTransition.duration(200)}
            >
              <TactilePressable
                onPress={() => void askNotificationPermission()}
              >
                <GlassCard
                  useBlur
                  style={[
                    styles.permBanner,
                    styles.glassHighlightBorder,
                    { borderColor: theme.glassBorder },
                  ]}
                >
                  <LinearGradient
                    colors={specularColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View
                    style={[
                      styles.iconGlassBadge,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(255, 255, 255, 0.55)',
                      },
                    ]}
                  >
                    <BellRing size={18} color={theme.highlight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.permTitle, { color: theme.primaryText }]}
                    >
                      Enable notifications
                    </Text>
                    <Text
                      style={[styles.permSub, { color: theme.secondaryText }]}
                    >
                      Tap to allow Puwali to alert you on time.
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.permPill,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(167, 139, 250, 0.18)'
                          : 'rgba(121, 101, 216, 0.12)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.permAction,
                        { color: theme.primaryAccent },
                      ]}
                    >
                      Allow
                    </Text>
                  </View>
                </GlassCard>
              </TactilePressable>
            </Animated.View>
          ) : null}

          {/* Overview Frosted Glass Card */}
          <Animated.View
            entering={FadeInDown.delay(130).duration(240)}
            layout={LinearTransition.duration(200)}
          >
            <GlassCard
              useBlur
              style={[
                styles.overviewCard,
                styles.glassHighlightBorder,
                { borderColor: theme.glassBorder },
              ]}
            >
              <LinearGradient
                colors={specularColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Animated.Text
                    key={`upcoming-${upcoming.length}`}
                    entering={FadeIn.duration(250)}
                    style={[styles.statNumber, { color: theme.primaryAccent }]}
                  >
                    {upcoming.length}
                  </Animated.Text>
                  <Text
                    style={[styles.statLabel, { color: theme.secondaryText }]}
                  >
                    Remaining
                  </Text>
                </View>

                <View
                  style={[styles.divider, { backgroundColor: theme.glassBorder }]}
                />

                <View style={styles.statBox}>
                  <Animated.Text
                    key={`completed-${completed.length}`}
                    entering={FadeIn.duration(250)}
                    style={[
                      styles.statNumber,
                      { color: theme.secondaryAccent },
                    ]}
                  >
                    {completed.length}
                  </Animated.Text>
                  <Text
                    style={[styles.statLabel, { color: theme.secondaryText }]}
                  >
                    Completed
                  </Text>
                </View>
              </View>

              {nextUpcoming ? (
                <Animated.View
                  key={nextUpcoming.key}
                  entering={FadeIn.duration(300)}
                  exiting={FadeOut.duration(200)}
                  layout={LinearTransition.duration(200)}
                >
                  <TactilePressable
                    onPress={() =>
                      router.push(`/reminders/${nextUpcoming.reminder.id}`)
                    }
                    style={[
                      styles.nextBox,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(167, 139, 250, 0.14)'
                          : 'rgba(255, 255, 255, 0.45)',
                        borderColor: theme.glassBorder,
                      },
                    ]}
                  >
                    <View style={styles.nextBadgeRow}>
                      <Sparkles size={13} color={theme.highlight} />
                      <Text
                        style={[styles.nextLabel, { color: theme.highlight }]}
                      >
                        Next up
                      </Text>
                    </View>
                    <View style={styles.nextDetailRow}>
                      <Text
                        style={[
                          styles.nextTitle,
                          { color: theme.primaryText },
                        ]}
                        numberOfLines={1}
                      >
                        {nextUpcoming.reminder.title}
                      </Text>
                      <View
                        style={[
                          styles.nextTimeChip,
                          {
                            backgroundColor: theme.isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'rgba(121, 101, 216, 0.12)',
                          },
                        ]}
                      >
                        <Clock size={12} color={theme.primaryAccent} />
                        <Text
                          style={[
                            styles.nextTimeText,
                            { color: theme.primaryAccent },
                          ]}
                        >
                          {formatTime(
                            nextUpcoming.occurrenceTime,
                            settings.timeFormat
                          )}
                        </Text>
                      </View>
                    </View>
                  </TactilePressable>
                </Animated.View>
              ) : null}
            </GlassCard>
          </Animated.View>

          {/* Timeline or Empty State */}
          {todayOccurrences.length === 0 ? (
            <Animated.View
              entering={FadeInDown.delay(200).duration(240)}
            >
              <EmptyState
                title="Nothing planned for now."
                subtitle="Create a reminder and let Puwali take care of the timing."
                actionLabel="Add Reminder"
                onAction={() => router.push('/reminders/create')}
              />
            </Animated.View>
          ) : (
            <Animated.View
              layout={LinearTransition.duration(200)}
              style={styles.sections}
            >
              {upcoming.length > 0 ? (
                <Animated.View
                  entering={FadeInDown.delay(180).duration(240)}
                  layout={LinearTransition.duration(200)}
                  style={styles.section}
                >
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Upcoming ({upcoming.length})
                  </Text>
                  {upcoming.map((occ, idx) => (
                    <Animated.View
                      key={occ.key}
                      entering={FadeInDown.delay(idx * 45)
                        .duration(380)
                        }
                      exiting={FadeOut.duration(200)}
                      layout={LinearTransition.duration(200)}
                    >
                      <ReminderCard
                        occurrence={occ}
                        timeFormat={settings.timeFormat}
                        index={idx}
                        onPress={() =>
                          router.push(`/reminders/${occ.reminder.id}`)
                        }
                        onToggleComplete={() =>
                          void toggleOccurrenceComplete(occ)
                        }
                        onSnooze={() => setSnoozeTarget(occ)}
                      />
                    </Animated.View>
                  ))}
                </Animated.View>
              ) : (
                <Animated.View
                  entering={FadeInDown.duration(240)}
                  exiting={FadeOut.duration(200)}
                  layout={LinearTransition.duration(200)}
                >
                  <GlassCard
                    useBlur
                    style={[
                      styles.allDoneCard,
                      styles.glassHighlightBorder,
                      { borderColor: theme.glassBorder },
                    ]}
                  >
                    <LinearGradient
                      colors={specularColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <CheckCircle2 size={22} color={theme.secondaryAccent} />
                    <Text
                      style={[
                        styles.allDoneText,
                        { color: theme.primaryText },
                      ]}
                    >
                      All caught up for today!
                    </Text>
                  </GlassCard>
                </Animated.View>
              )}

              {completed.length > 0 ? (
                <Animated.View
                  entering={FadeInDown.delay(220).duration(240)}
                  layout={LinearTransition.duration(200)}
                  style={styles.section}
                >
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Completed ({completed.length})
                  </Text>
                  {completed.map((occ, idx) => (
                    <Animated.View
                      key={occ.key}
                      entering={FadeInDown.delay(idx * 40)
                        .duration(350)
                        }
                      exiting={FadeOut.duration(200)}
                      layout={LinearTransition.duration(200)}
                    >
                      <ReminderCard
                        occurrence={occ}
                        timeFormat={settings.timeFormat}
                        index={idx}
                        onPress={() =>
                          router.push(`/reminders/${occ.reminder.id}`)
                        }
                        onToggleComplete={() =>
                          void toggleOccurrenceComplete(occ)
                        }
                        onSnooze={() => setSnoozeTarget(occ)}
                      />
                    </Animated.View>
                  ))}
                </Animated.View>
              ) : null}
            </Animated.View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Snooze Duration Bottom Sheet */}
      <BottomSheet
        visible={snoozeTarget !== null}
        onClose={() => setSnoozeTarget(null)}
        title="Snooze Reminder"
      >
        <Text style={[styles.snoozePrompt, { color: theme.secondaryText }]}>
          {snoozeTarget
            ? `Remind me again about "${snoozeTarget.reminder.title}" in:`
            : ''}
        </Text>
        <View style={styles.snoozeGrid}>
          {SNOOZE_OPTIONS.map((opt, idx) => {
            const isDefault = opt.minutes === settings.defaultSnoozeMinutes;
            return (
              <Animated.View
                key={opt.minutes}
                entering={FadeInDown.delay(idx * 35).duration(300)}
                style={styles.snoozeItemWrapper}
              >
                <TactilePressable
                  onPress={() => {
                    if (snoozeTarget) {
                      void snoozeOccurrence(snoozeTarget, opt.minutes);
                      setSnoozeTarget(null);
                    }
                  }}
                  style={[
                    styles.snoozeOption,
                    {
                      backgroundColor: isDefault
                        ? theme.isDark
                          ? 'rgba(167, 139, 250, 0.16)'
                          : 'rgba(121, 101, 216, 0.12)'
                        : theme.cardBackground,
                      borderColor: isDefault
                        ? theme.primaryAccent
                        : theme.glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.snoozeOptionText,
                      {
                        color: isDefault
                          ? theme.primaryAccent
                          : theme.primaryText,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TactilePressable>
              </Animated.View>
            );
          })}
        </View>
      </BottomSheet>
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
    top: -60,
    right: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  ambientOrbMid: {
    position: 'absolute',
    top: 230,
    left: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  dateText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    marginBottom: 2,
  },
  greetingText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 27,
    letterSpacing: -0.4,
  },
  glassHighlightBorder: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 14,
  },
  iconGlassBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  permSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  permPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  permAction: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  overviewCard: {
    padding: 18,
    marginBottom: 24,
    gap: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
  },
  statLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 36,
  },
  nextBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  nextBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nextLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  nextDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nextTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    flex: 1,
  },
  nextTimeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  nextTimeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
  },
  sections: {
    gap: 20,
  },
  section: {
    gap: 2,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  allDoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
  },
  allDoneText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
  },
  snoozePrompt: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    marginBottom: 16,
  },
  snoozeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  snoozeItemWrapper: {
    width: '48%',
    flexGrow: 1,
  },
  snoozeOption: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  snoozeOptionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
});