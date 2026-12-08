import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import {
  addDays,
  getDaysInMonth,
  MONTH_NAMES,
  parseLocalDateKey,
  toLocalDateKey,
} from '../utils/dateUtils';
import { BottomSheet } from './BottomSheet';

interface DatePickerModalProps {
  visible: boolean;
  initialDateKey: string;
  title?: string;
  onClose: () => void;
  onConfirm: (dateKey: string) => void;
}

const WEEK_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DatePickerModal({
  visible,
  initialDateKey,
  title = 'Select Date',
  onClose,
  onConfirm,
}: DatePickerModalProps) {
  const { theme } = useTheme();
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth() + 1);
  const [selectedKey, setSelectedKey] = useState(initialDateKey);

  useEffect(() => {
    if (visible) {
      const parsed = parseLocalDateKey(initialDateKey);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth() + 1);
      setSelectedKey(initialDateKey);
    }
  }, [visible, initialDateKey]);

  const weeks = useMemo(() => {
    const firstDayWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
    const daysCount = getDaysInMonth(viewYear, viewMonth);
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysCount; d++) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const rows: Array<Array<number | null>> = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(addDays(new Date(), 1));

  const selectDate = (key: string) => {
    setSelectedKey(key);
    onConfirm(key);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {/* Quick Today / Tomorrow shortcuts */}
      <View style={styles.quickRow}>
        {[
          { label: 'Today', key: todayKey },
          { label: 'Tomorrow', key: tomorrowKey },
        ].map((item) => {
          const active = selectedKey === item.key;
          return (
            <Pressable
              key={item.label}
              onPress={() => selectDate(item.key)}
              style={[
                styles.quickChip,
                {
                  backgroundColor: active ? theme.primaryAccent : theme.inputBackground,
                },
              ]}
            >
              <Text
                style={[
                  styles.quickChipText,
                  { color: active ? '#FFFFFF' : theme.primaryText },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Month navigation */}
      <View style={styles.monthBar}>
        <Pressable
          onPress={goPrevMonth}
          style={[styles.navBtn, { backgroundColor: theme.inputBackground }]}
          accessibilityLabel="Previous month"
        >
          <ChevronLeft size={20} color={theme.primaryText} />
        </Pressable>
        <Text style={[styles.monthTitle, { color: theme.primaryText }]}>
          {MONTH_NAMES[viewMonth - 1]} {viewYear}
        </Text>
        <Pressable
          onPress={goNextMonth}
          style={[styles.navBtn, { backgroundColor: theme.inputBackground }]}
          accessibilityLabel="Next month"
        >
          <ChevronRight size={20} color={theme.primaryText} />
        </Pressable>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {WEEK_HEADERS.map((w) => (
          <View key={w} style={styles.cellSlot}>
            <Text style={[styles.weekHeaderText, { color: theme.mutedText }]}>
              {w}
            </Text>
          </View>
        ))}
      </View>

      {/* Explicit 7-column calendar rows */}
      <View style={styles.rowsContainer}>
        {weeks.map((week, rowIdx) => (
          <View key={`row_${rowIdx}`} style={styles.weekRow}>
            {week.map((day, colIdx) => {
              if (day === null) {
                return <View key={`empty_${rowIdx}_${colIdx}`} style={styles.cellSlot} />;
              }

              const cellKey = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const isSelected = cellKey === selectedKey;
              const isToday = cellKey === todayKey;

              return (
                <View key={cellKey} style={styles.cellSlot}>
                  <Pressable
                    onPress={() => selectDate(cellKey)}
                    style={({ pressed }) => [
                      styles.dayPill,
                      {
                        backgroundColor: isSelected
                          ? theme.primaryAccent
                          : isToday
                          ? theme.inputBackground
                          : 'transparent',
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${MONTH_NAMES[viewMonth - 1]} ${day}, ${viewYear}`}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: isSelected
                            ? '#FFFFFF'
                            : isToday
                            ? theme.primaryAccent
                            : theme.primaryText,
                          fontFamily:
                            isSelected || isToday
                              ? 'Inter_600SemiBold'
                              : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quickChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowsContainer: {
    gap: 4,
    marginTop: 6,
  },
  cellSlot: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekHeaderText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  dayPill: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 14,
  },
});
