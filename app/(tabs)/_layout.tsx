import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { BottomSheet } from '../../src/components/BottomSheet';
import { FloatingTabBar } from '../../src/components/FloatingTabBar';
import { useBellora } from '../../src/context/BelloraContext';

export default function TabsLayout() {
  const {
    theme,
    showExactAlarmPrompt,
    dismissExactAlarmPrompt,
    askExactAlarmPermission,
  } = useBellora();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
        <Tabs.Screen name="reminders" options={{ title: 'Reminders' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>

      {/* One-time Android 12+ Exact Alarm explanation sheet on launch */}
      <BottomSheet
        visible={showExactAlarmPrompt}
        onClose={dismissExactAlarmPrompt}
        title="Enable Exact Timing"
      >
        <View style={styles.iconRow}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: 'rgba(167, 139, 250, 0.14)' },
            ]}
          >
            <ShieldAlert size={24} color={theme.primaryAccent} />
          </View>
        </View>
        <Text style={[styles.desc, { color: theme.secondaryText }]}>
          Android requires Alarms & Reminders permission so Puwali can deliver
          medicine and time-sensitive reminders at the exact scheduled minute.
          Without it, the system may delay notifications slightly.
        </Text>
        <Pressable
          onPress={() => void askExactAlarmPermission()}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: theme.primaryAccent,
              opacity: pressed ? 0.86 : 1,
            },
          ]}
        >
          <Text style={styles.primaryBtnText}>Allow Exact Alarms</Text>
        </Pressable>
        <Pressable onPress={dismissExactAlarmPrompt} style={styles.laterBtn}>
          <Text style={[styles.laterText, { color: theme.secondaryText }]}>
            Not Now
          </Text>
        </Pressable>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  iconRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 20,
  },
  primaryBtn: {
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  laterBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  laterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
});
