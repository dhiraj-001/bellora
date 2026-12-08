import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { CalendarCheck2, ListTodo, Plus, Settings } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBellora } from '../context/BelloraContext';

interface TabRoute {
  key: string;
  name: string;
}

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: TabRoute[];
  };
  emitter?: {
    emit: (options: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: boolean;
    }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
}

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  }
> = {
  index: { label: 'Today', Icon: CalendarCheck2 },
  reminders: { label: 'Reminders', Icon: ListTodo },
  settings: { label: 'Settings', Icon: Settings },
};

export function FloatingTabBar({
  state,
  emitter,
  navigateToTab,
  navigation,
}: FloatingTabBarProps) {
  const { theme, triggerHaptic } = useBellora();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const bottomOffset = Math.max(insets.bottom, 14);
  const canBlur = theme.isDark && Platform.OS === 'ios';

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: bottomOffset }]}>
      {/* Symmetric 3-Tab Floating Glass Pill */}
      <View
        style={[
          styles.tabsPill,
          {
            borderColor: theme.glassBorder,
            backgroundColor: canBlur
              ? 'rgba(15, 21, 41, 0.58)'
              : theme.tabBarBackground,
            shadowColor: theme.isDark ? '#000000' : '#4C437A',
          },
        ]}
      >
        {canBlur ? (
          <BlurView
            intensity={40}
            tint="dark"
            style={[StyleSheet.absoluteFill, { borderRadius: 30 }]}
          />
        ) : null}

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const cfg = TAB_CONFIG[route.name] ?? {
            label: route.name,
            Icon: CalendarCheck2,
          };
          const { Icon, label } = cfg;

          const onPress = () => {
            const event = emitter
              ? emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
              : navigation?.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
            if (!isFocused && !event?.defaultPrevented) {
              triggerHaptic('light');
              if (navigateToTab) {
                navigateToTab(route.key);
              } else {
                navigation?.navigate(route.name);
              }
            }
          };

          const activePillBg = theme.isDark
            ? 'rgba(167, 139, 250, 0.18)'
            : 'rgba(121, 101, 216, 0.12)';

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              style={({ pressed }) => [
                styles.tabItem,
                {
                  backgroundColor: isFocused ? activePillBg : 'transparent',
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
              ]}
            >
              <Icon
                size={19}
                color={isFocused ? theme.primaryAccent : theme.mutedText}
                strokeWidth={isFocused ? 2.3 : 1.9}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? theme.primaryText : theme.mutedText,
                    fontFamily: isFocused ? 'Inter_600SemiBold' : 'Inter_500Medium',
                  },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Detached Circular Add Button */}
      <Pressable
        onPress={() => {
          triggerHaptic('medium');
          router.push('/reminders/create');
        }}
        accessibilityRole="button"
        accessibilityLabel="Add reminder"
        style={({ pressed }) => [
          styles.addCircle,
          {
            backgroundColor: theme.primaryAccent,
            shadowColor: theme.primaryAccent,
            borderColor: theme.isDark
              ? 'rgba(255, 255, 255, 0.22)'
              : 'rgba(255, 255, 255, 0.45)',
            transform: [{ scale: pressed ? 0.92 : 1 }],
          },
        ]}
      >
        <Plus size={24} color="#FFFFFF" strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tabsPill: {
    flex: 1,
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderRadius: 31,
    borderWidth: 1,
    overflow: 'hidden',
    gap: 4,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.26,
    shadowRadius: 18,
    elevation: 10,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    gap: 2,
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
  addCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 14,
    elevation: 8,
  },
});
