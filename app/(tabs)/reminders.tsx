import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, Search, X } from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { CategoryIcon } from '../../src/components/CategoryIcon';
import { EmptyState } from '../../src/components/EmptyState';
import { GlassCard } from '../../src/components/GlassCard';
import { CATEGORIES } from '../../src/constants/categories';
import { useBellora } from '../../src/context/BelloraContext';
import { ReminderCategory } from '../../src/types/reminder';
import { formatShortDate, toLocalDateKey } from '../../src/utils/dateUtils';
import {
  formatShortRepeatLabel,
  getNextOccurrenceDateTime,
} from '../../src/utils/recurrenceUtils';
import { formatTime, toTimeString } from '../../src/utils/timeUtils';

type FilterType = 'all' | ReminderCategory;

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

export default function RemindersScreen() {
  const { theme, settings, reminders, toggleReminder } = useBellora();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterType>('all');

  const filterPills: Array<{ id: FilterType; label: string }> = [
    { id: 'all', label: 'All' },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
  ];

  const filteredReminders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reminders.filter((r) => {
      if (selectedCategory !== 'all' && r.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.description?.toLowerCase().includes(q) ?? false) ||
        (r.medicineInstructions?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [reminders, selectedCategory, query]);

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
              opacity: theme.isDark ? 0.17 : 0.13,
            },
          ]}
        />
        <View
          style={[
            styles.ambientOrbBottom,
            {
              backgroundColor: theme.secondaryAccent,
              opacity: theme.isDark ? 0.13 : 0.11,
            },
          ]}
        />
      </View>

      <SafeAreaView style={styles.safe} edges={['top']}>
        <Animated.View
          entering={FadeInDown.duration(240)}
          style={styles.header}
        >
          <Text style={[styles.title, { color: theme.primaryText }]}>
            Reminders
          </Text>
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(255, 255, 255, 0.55)',
                borderColor: theme.glassBorder,
              },
            ]}
          >
            <Text style={[styles.countText, { color: theme.secondaryText }]}>
              {reminders.length} total
            </Text>
          </View>
        </Animated.View>

        {/* Glass Search Input */}
        <Animated.View
          entering={FadeInDown.delay(70).duration(240)}
          style={styles.searchWrap}
        >
          <GlassCard
            useBlur
            style={[
              styles.searchCard,
              styles.glassClip,
              { borderColor: theme.glassBorder },
            ]}
            borderRadius={16}
          >
            <LinearGradient
              colors={specularColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Search size={17} color={theme.secondaryText} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search reminders..."
              placeholderTextColor={theme.mutedText}
              style={[styles.searchInput, { color: theme.primaryText }]}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)}>
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <X size={16} color={theme.secondaryText} />
                </Pressable>
              </Animated.View>
            ) : null}
          </GlassCard>
        </Animated.View>

        {/* Category Filter Pills */}
        <Animated.View
          entering={FadeInDown.delay(120).duration(240)}
          style={styles.filtersContainer}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersRow}
          >
            {filterPills.map((pill) => {
              const active = selectedCategory === pill.id;
              return (
                <TactilePressable
                  key={pill.id}
                  onPress={() => setSelectedCategory(pill.id)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active
                        ? theme.primaryAccent
                        : theme.isDark
                        ? 'rgba(255, 255, 255, 0.06)'
                        : 'rgba(255, 255, 255, 0.52)',
                      borderColor: active
                        ? theme.primaryAccent
                        : theme.glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: active ? '#FFFFFF' : theme.secondaryText },
                    ]}
                  >
                    {pill.label}
                  </Text>
                </TactilePressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {filteredReminders.length === 0 ? (
            <Animated.View
              key="empty-state"
              entering={FadeInDown.delay(80).duration(240)}
              exiting={FadeOut.duration(180)}
            >
              <EmptyState
                title={
                  reminders.length === 0
                    ? 'No reminders yet.'
                    : 'No matching reminders.'
                }
                subtitle={
                  reminders.length === 0
                    ? 'Tap below to create your first medicine, daily, or personal reminder.'
                    : 'Try a different search term or category filter.'
                }
                actionLabel={
                  reminders.length === 0 ? 'Create Reminder' : undefined
                }
                onAction={
                  reminders.length === 0
                    ? () => router.push('/reminders/create')
                    : undefined
                }
              />
            </Animated.View>
          ) : (
            <Animated.View
              layout={LinearTransition.duration(200)}
            >
              {filteredReminders.map((item, idx) => {
                const nextDt = item.enabled
                  ? getNextOccurrenceDateTime(item)
                  : null;
                const nextLabel = nextDt
                  ? `${formatShortDate(toLocalDateKey(nextDt))} · ${formatTime(
                      toTimeString(nextDt.getHours(), nextDt.getMinutes()),
                      settings.timeFormat
                    )}`
                  : item.enabled
                  ? 'Completed'
                  : 'Paused';

                return (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.delay(Math.min(idx * 35, 240))
                      .duration(360)
                      }
                    exiting={FadeOut.duration(180)}
                    layout={LinearTransition.duration(200)}
                  >
                    <TactilePressable
                      onPress={() => router.push(`/reminders/${item.id}`)}
                    >
                      <GlassCard
                        useBlur
                        style={[
                          styles.itemCard,
                          styles.glassClip,
                          {
                            borderColor: item.enabled
                              ? theme.glassBorder
                              : theme.isDark
                              ? 'rgba(255, 255, 255, 0.05)'
                              : 'rgba(255, 255, 255, 0.35)',
                            opacity: item.enabled ? 1 : 0.78,
                          },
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
                            styles.iconHalo,
                            {
                              backgroundColor: theme.isDark
                                ? 'rgba(255, 255, 255, 0.06)'
                                : 'rgba(255, 255, 255, 0.5)',
                            },
                          ]}
                        >
                          <CategoryIcon
                            category={item.category}
                            size={18}
                            boxSize={40}
                          />
                        </View>

                        <View style={styles.itemInfo}>
                          <Text
                            style={[
                              styles.itemTitle,
                              {
                                color: item.enabled
                                  ? theme.primaryText
                                  : theme.mutedText,
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>

                          <Text
                            style={[
                              styles.itemRepeat,
                              { color: theme.secondaryText },
                            ]}
                          >
                            {formatShortRepeatLabel(item)}
                          </Text>

                          <View style={styles.nextRow}>
                            <View
                              style={[
                                styles.nextPill,
                                {
                                  backgroundColor: item.enabled
                                    ? theme.isDark
                                      ? 'rgba(167, 139, 250, 0.14)'
                                      : 'rgba(121, 101, 216, 0.1)'
                                    : 'transparent',
                                },
                              ]}
                            >
                              <Clock
                                size={12}
                                color={
                                  item.enabled
                                    ? theme.primaryAccent
                                    : theme.mutedText
                                }
                              />
                              <Text
                                style={[
                                  styles.nextText,
                                  {
                                    color: item.enabled
                                      ? theme.primaryAccent
                                      : theme.mutedText,
                                  },
                                ]}
                              >
                                {nextLabel}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <Switch
                          value={item.enabled}
                          onValueChange={(val) =>
                            void toggleReminder(item.id, val)
                          }
                          trackColor={{
                            false: theme.inputBackground,
                            true: theme.primaryAccent,
                          }}
                          thumbColor="#FFFFFF"
                        />
                      </GlassCard>
                    </TactilePressable>
                  </Animated.View>
                );
              })}
            </Animated.View>
          )}
        </ScrollView>
      </SafeAreaView>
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
    left: -60,
    width: 230,
    height: 230,
    borderRadius: 115,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: 110,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    marginBottom: 14,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    letterSpacing: -0.4,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  countText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
  },
  searchWrap: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  glassClip: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14.5,
  },
  filtersContainer: {
    marginBottom: 10,
  },
  filtersRow: {
    paddingHorizontal: 20,
    gap: 8,
    paddingVertical: 4,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 110,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  iconHalo: {
    borderRadius: 14,
    padding: 2,
  },
  itemInfo: {
    flex: 1,
    gap: 3,
  },
  itemTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
  },
  itemRepeat: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  nextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
  },
  nextText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
});