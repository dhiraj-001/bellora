import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import { TimeFormat } from '../types/reminder';
import { formatTime, parseTimeString, toTimeString } from '../utils/timeUtils';
import { BottomSheet } from './BottomSheet';

interface TimePickerModalProps {
  visible: boolean;
  initialTime: string;
  timeFormat: TimeFormat;
  onClose: () => void;
  onConfirm: (time: string) => void;
}

const ITEM_HEIGHT = 44;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT; // 220
const EDGE_PADDING = ITEM_HEIGHT * 2; // 88 (places index 0 at center band y=88..132)

interface WheelColumnProps {
  items: string[];
  selectedIndex: number;
  visible: boolean;
  onSelectIndex: (index: number) => void;
  width?: number;
}

function WheelColumn({
  items,
  selectedIndex,
  visible,
  onSelectIndex,
  width = 72,
}: WheelColumnProps) {
  const { theme } = useTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const isUserDragging = useRef(false);

  const snapOffsets = useMemo(
    () => items.map((_, i) => i * ITEM_HEIGHT),
    [items]
  );

  // Sync scroll position when modal opens
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: selectedIndex * ITEM_HEIGHT,
        animated: false,
      });
    }, 40);
    return () => clearTimeout(timer);
    // Only snap without animation when modal opens or external selectedIndex changes while not dragging
  }, [visible, selectedIndex]);

  const commitOffset = (y: number) => {
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(y / ITEM_HEIGHT)));
    if (idx !== selectedIndex) {
      onSelectIndex(idx);
    }
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isUserDragging.current = false;
    commitOffset(e.nativeEvent.contentOffset.y);
  };

  return (
    <View style={[styles.wheelContainer, { width, height: WHEEL_HEIGHT }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToOffsets={snapOffsets}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: EDGE_PADDING }}
        onScrollBeginDrag={() => {
          isUserDragging.current = true;
        }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={(e) => {
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) {
            handleScrollEnd(e);
          }
        }}
      >
        {items.map((label, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <Pressable
              key={`${label}_${idx}`}
              onPress={() => {
                scrollRef.current?.scrollTo({
                  y: idx * ITEM_HEIGHT,
                  animated: true,
                });
                onSelectIndex(idx);
              }}
              style={styles.wheelItem}
            >
              <Text
                style={[
                  styles.wheelText,
                  {
                    color: isSelected ? theme.primaryText : theme.mutedText,
                    fontFamily: isSelected ? 'Inter_700Bold' : 'Inter_500Medium',
                    fontSize: isSelected ? 22 : 17,
                    opacity: isSelected ? 1 : 0.55,
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function TimePickerModal({
  visible,
  initialTime,
  timeFormat,
  onClose,
  onConfirm,
}: TimePickerModalProps) {
  const { theme } = useTheme();
  const [hour24, setHour24] = useState(9);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (visible) {
      const parsed = parseTimeString(initialTime);
      setHour24(parsed.hour);
      setMinute(parsed.minute);
    }
  }, [visible, initialTime]);

  const hours12Items = useMemo(
    () => ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
    []
  );
  const hours24Items = useMemo(
    () => Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')),
    []
  );
  const minuteItems = useMemo(
    () => Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')),
    []
  );

  const isPM = hour24 >= 12;
  const hourIndex = timeFormat === '24h' ? hour24 : hour24 % 12;

  const handleHourSelect = (idx: number) => {
    if (timeFormat === '24h') {
      setHour24(idx);
    } else {
      setHour24(isPM ? (idx === 0 ? 12 : idx + 12) : idx);
    }
  };

  const togglePeriod = (targetPM: boolean) => {
    setHour24((h) => {
      if (targetPM && h < 12) return h + 12;
      if (!targetPM && h >= 12) return h - 12;
      return h;
    });
  };

  const formattedPreview = formatTime(toTimeString(hour24, minute), timeFormat);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Select Time">
      {/* Selected time preview badge */}
      <View
        style={[
          styles.previewPill,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.glassBorder,
          },
        ]}
      >
        <Text style={[styles.previewText, { color: theme.primaryAccent }]}>
          {formattedPreview}
        </Text>
      </View>

      <View style={styles.mainRow}>
        {/* Scoped Wheel Stage (Hour : Minute + Selection Band) */}
        <View
          style={[
            styles.wheelStage,
            {
              backgroundColor: theme.cardBackground,
              borderColor: theme.glassBorder,
            },
          ]}
        >
          {/* Center selection highlight band strictly behind Hour & Minute */}
          <View
            pointerEvents="none"
            style={[
              styles.selectionBand,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(167, 139, 250, 0.16)'
                  : 'rgba(121, 101, 216, 0.11)',
                borderColor: theme.isDark
                  ? 'rgba(167, 139, 250, 0.28)'
                  : 'rgba(121, 101, 216, 0.22)',
              },
            ]}
          />

          <WheelColumn
            items={timeFormat === '24h' ? hours24Items : hours12Items}
            selectedIndex={hourIndex}
            visible={visible}
            onSelectIndex={handleHourSelect}
          />

          <Text style={[styles.colon, { color: theme.primaryText }]}>:</Text>

          <WheelColumn
            items={minuteItems}
            selectedIndex={minute}
            visible={visible}
            onSelectIndex={setMinute}
          />
        </View>

        {/* Clean AM / PM selector outside the wheel stage */}
        {timeFormat === '12h' ? (
          <View
            style={[
              styles.periodBox,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.glassBorder,
              },
            ]}
          >
            <Pressable
              onPress={() => togglePeriod(false)}
              style={[
                styles.periodBtn,
                {
                  backgroundColor: !isPM ? theme.primaryAccent : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.periodText,
                  { color: !isPM ? '#FFFFFF' : theme.secondaryText },
                ]}
              >
                AM
              </Text>
            </Pressable>
            <Pressable
              onPress={() => togglePeriod(true)}
              style={[
                styles.periodBtn,
                {
                  backgroundColor: isPM ? theme.primaryAccent : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.periodText,
                  { color: isPM ? '#FFFFFF' : theme.secondaryText },
                ]}
              >
                PM
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={() => {
          onConfirm(toTimeString(hour24, minute));
          onClose();
        }}
        style={({ pressed }) => [
          styles.confirmBtn,
          {
            backgroundColor: theme.primaryAccent,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Check size={18} color="#FFFFFF" strokeWidth={2.5} />
        <Text style={styles.confirmText}>Set Time</Text>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  previewPill: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  previewText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    letterSpacing: 0.4,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  wheelStage: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: WHEEL_HEIGHT,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  selectionBand: {
    position: 'absolute',
    top: EDGE_PADDING,
    left: 10,
    right: 10,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    borderWidth: 1,
  },
  wheelContainer: {
    overflow: 'hidden',
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  colon: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    marginHorizontal: 4,
    includeFontPadding: false,
  },
  periodBox: {
    padding: 5,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
  },
  periodBtn: {
    width: 58,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  confirmBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  confirmText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
});
