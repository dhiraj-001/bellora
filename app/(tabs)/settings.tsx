import React, { useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BatteryCharging,
  Bell,
  ChevronRight,
  Clock,
  ExternalLink,
  Moon,
  Send,
  ShieldAlert,
  Smartphone,
  Sun,
  Volume2,
} from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { BelloraLogo } from '../../src/components/BelloraLogo';
import { BottomSheet } from '../../src/components/BottomSheet';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassDialog } from '../../src/components/GlassDialog';
import { SoundSelector } from '../../src/components/SoundSelector';
import { SNOOZE_OPTIONS, SOUND_MAP } from '../../src/constants/sounds';
import { useBellora } from '../../src/context/BelloraContext';
import { sendTestNotification } from '../../src/notifications/notificationService';
import { SnoozeDuration, ThemeMode } from '../../src/types/reminder';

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
  scaleTo = 0.97,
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

export default function SettingsScreen() {
  const {
    theme,
    settings,
    permissionState,
    askNotificationPermission,
    askExactAlarmPermission,
    updateSetting,
  } = useBellora();

  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [exactAlarmSheetOpen, setExactAlarmSheetOpen] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [dialogMessage, setDialogMessage] = useState<string | null>(null);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const currentSoundLabel = SOUND_MAP[settings.defaultSound]?.label ?? 'Default';

  const handleTestNotification = async () => {
    const res = await sendTestNotification(settings.defaultSound);
    setTestFeedback(res.message);
    if (!res.sent) {
      setDialogMessage(res.message);
    }
  };

  const handleNotificationPermissionPress = async () => {
    if (permissionState.granted) {
      await Linking.openSettings();
      return;
    }
    if (permissionState.canAskAgain) {
      await askNotificationPermission();
    } else {
      await Linking.openSettings();
    }
  };

  const handleBatteryOptimizationPress = async () => {
    if (Platform.OS !== 'android') return;
    try {
      await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
    } catch {
      await Linking.openSettings();
    }
  };

  const themeOptions: Array<{
    id: ThemeMode;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'system',
      label: 'System',
      icon: (
        <Smartphone
          size={15}
          color={settings.themeMode === 'system' ? '#FFFFFF' : theme.primaryText}
        />
      ),
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: (
        <Moon
          size={15}
          color={settings.themeMode === 'dark' ? '#FFFFFF' : theme.primaryText}
        />
      ),
    },
    {
      id: 'light',
      label: 'Light',
      icon: (
        <Sun
          size={15}
          color={settings.themeMode === 'light' ? '#FFFFFF' : theme.primaryText}
        />
      ),
    },
  ];

  const specularColors: [string, string] = theme.isDark
    ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.01)']
    : ['rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0.08)'];

  const badgeBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(255, 255, 255, 0.55)';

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

      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.Text
            entering={FadeInDown.duration(240)}
            style={[styles.headerTitle, { color: theme.primaryText }]}
          >
            Settings
          </Animated.Text>

          {/* Notifications & Sound */}
          <Animated.View
            entering={FadeInDown.delay(60).duration(240)}
            layout={LinearTransition.duration(200)}
          >
            <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>
              Notifications
            </Text>
            <GlassCard
              useBlur
              style={[
                styles.groupCard,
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
                onPress={() => setSoundSheetOpen(true)}
                scaleTo={0.985}
                style={styles.row}
              >
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
                    <Volume2 size={18} color={theme.primaryAccent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                      Default Notification Sound
                    </Text>
                    <Animated.Text
                      key={currentSoundLabel}
                      entering={FadeIn.duration(220)}
                      style={[styles.rowSub, { color: theme.secondaryText }]}
                    >
                      {currentSoundLabel}
                    </Animated.Text>
                  </View>
                </View>
                <ChevronRight size={18} color={theme.mutedText} />
              </TactilePressable>

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <TactilePressable
                onPress={() => void handleNotificationPermissionPress()}
                scaleTo={0.985}
                style={styles.row}
              >
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
                    <Bell
                      size={18}
                      color={
                        permissionState.granted
                          ? theme.secondaryAccent
                          : theme.highlight
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                      Notification Permission
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                      {permissionState.granted
                        ? 'Allowed · Tap to manage in system settings'
                        : 'Disabled · Tap to enable'}
                    </Text>
                  </View>
                </View>
                {!permissionState.granted ? (
                  <View
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(167, 139, 250, 0.18)'
                          : 'rgba(121, 101, 216, 0.12)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionLink,
                        { color: theme.primaryAccent },
                      ]}
                    >
                      Enable
                    </Text>
                  </View>
                ) : (
                  <ChevronRight size={18} color={theme.mutedText} />
                )}
              </TactilePressable>

              {Platform.OS === 'android' && permissionState.exactAlarmSupported ? (
                <>
                  <View
                    style={[
                      styles.rowDivider,
                      { backgroundColor: theme.glassBorder },
                    ]}
                  />
                  <TactilePressable
                    onPress={() => setExactAlarmSheetOpen(true)}
                    scaleTo={0.985}
                    style={styles.row}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={[styles.iconBadge, { backgroundColor: badgeBg }]}
                      >
                        <ShieldAlert
                          size={18}
                          color={
                            permissionState.exactAlarmGranted
                              ? theme.secondaryAccent
                              : theme.highlight
                          }
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.rowTitle, { color: theme.primaryText }]}
                        >
                          Exact Alarm Timing
                        </Text>
                        <Text
                          style={[styles.rowSub, { color: theme.secondaryText }]}
                        >
                          {permissionState.exactAlarmGranted
                            ? 'Granted · Time-critical delivery active'
                            : 'Not granted · Best-effort timing'}
                        </Text>
                      </View>
                    </View>
                    {!permissionState.exactAlarmGranted ? (
                      <View
                        style={[
                          styles.actionPill,
                          {
                            backgroundColor: theme.isDark
                              ? 'rgba(167, 139, 250, 0.18)'
                              : 'rgba(121, 101, 216, 0.12)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.actionLink,
                            { color: theme.primaryAccent },
                          ]}
                        >
                          Review
                        </Text>
                      </View>
                    ) : (
                      <ChevronRight size={18} color={theme.mutedText} />
                    )}
                  </TactilePressable>
                </>
              ) : null}

              {Platform.OS === 'android' ? (
                <>
                  <View
                    style={[
                      styles.rowDivider,
                      { backgroundColor: theme.glassBorder },
                    ]}
                  />
                  <TactilePressable
                    onPress={() => void handleBatteryOptimizationPress()}
                    scaleTo={0.985}
                    style={styles.row}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={[styles.iconBadge, { backgroundColor: badgeBg }]}
                      >
                        <BatteryCharging
                          size={18}
                          color={theme.primaryAccent}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.rowTitle, { color: theme.primaryText }]}
                        >
                          Battery Optimization
                        </Text>
                        <Text
                          style={[styles.rowSub, { color: theme.secondaryText }]}
                        >
                          Allow unrestricted background delivery
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={18} color={theme.mutedText} />
                  </TactilePressable>
                </>
              ) : null}

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
                    <Clock size={18} color={theme.primaryAccent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                      Follow-up Every 2 Min
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                      Re-alert every 2 minutes until marked Done
                    </Text>
                  </View>
                </View>
                <Switch
                  value={settings.nagUntilDone}
                  onValueChange={(val) => void updateSetting('nagUntilDone', val)}
                  trackColor={{
                    false: theme.inputBackground,
                    true: theme.primaryAccent,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <TactilePressable
                onPress={() => void handleTestNotification()}
                scaleTo={0.985}
                style={styles.row}
              >
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
                    <Send size={18} color={theme.primaryAccent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                      Send Test Notification
                    </Text>
                    <Animated.Text
                      key={testFeedback ?? 'default-prompt'}
                      entering={FadeIn.duration(220)}
                      style={[styles.rowSub, { color: theme.secondaryText }]}
                    >
                      {testFeedback ?? 'Preview your default sound in 2 seconds'}
                    </Animated.Text>
                  </View>
                </View>
                <ChevronRight size={18} color={theme.mutedText} />
              </TactilePressable>
            </GlassCard>
          </Animated.View>

          {/* Preferences */}
          <Animated.View
            entering={FadeInDown.delay(130).duration(240)}
            layout={LinearTransition.duration(200)}
          >
            <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>
              Preferences
            </Text>
            <GlassCard
              useBlur
              style={[
                styles.groupCard,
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

              <View style={styles.row}>
                <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                  Haptic Feedback
                </Text>
                <Switch
                  value={settings.hapticsEnabled}
                  onValueChange={(val) =>
                    void updateSetting('hapticsEnabled', val)
                  }
                  trackColor={{
                    false: theme.inputBackground,
                    true: theme.primaryAccent,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <View style={styles.blockRow}>
                <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                  Appearance
                </Text>
                <View style={styles.segmentRow}>
                  {themeOptions.map((opt) => {
                    const active = settings.themeMode === opt.id;
                    return (
                      <TactilePressable
                        key={opt.id}
                        onPress={() => void updateSetting('themeMode', opt.id)}
                        scaleTo={0.96}
                        style={[
                          styles.segmentBtn,
                          {
                            backgroundColor: active
                              ? theme.primaryAccent
                              : theme.isDark
                              ? 'rgba(255, 255, 255, 0.06)'
                              : 'rgba(255, 255, 255, 0.5)',
                            borderColor: active
                              ? theme.primaryAccent
                              : theme.glassBorder,
                          },
                        ]}
                      >
                        {opt.icon}
                        <Text
                          style={[
                            styles.segmentText,
                            { color: active ? '#FFFFFF' : theme.primaryText },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TactilePressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <View style={styles.blockRow}>
                <View style={styles.inlineLabel}>
                  <Clock size={16} color={theme.secondaryText} />
                  <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                    Time Format
                  </Text>
                </View>
                <View style={styles.segmentRow}>
                  {(['12h', '24h'] as const).map((fmt) => {
                    const active = settings.timeFormat === fmt;
                    return (
                      <TactilePressable
                        key={fmt}
                        onPress={() => void updateSetting('timeFormat', fmt)}
                        scaleTo={0.96}
                        style={[
                          styles.segmentBtn,
                          {
                            backgroundColor: active
                              ? theme.primaryAccent
                              : theme.isDark
                              ? 'rgba(255, 255, 255, 0.06)'
                              : 'rgba(255, 255, 255, 0.5)',
                            borderColor: active
                              ? theme.primaryAccent
                              : theme.glassBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            { color: active ? '#FFFFFF' : theme.primaryText },
                          ]}
                        >
                          {fmt === '12h' ? '12-hour' : '24-hour'}
                        </Text>
                      </TactilePressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[styles.rowDivider, { backgroundColor: theme.glassBorder }]}
              />

              <View style={styles.blockRow}>
                <Text style={[styles.rowTitle, { color: theme.primaryText }]}>
                  Default Snooze Duration
                </Text>
                <View style={styles.segmentRow}>
                  {SNOOZE_OPTIONS.map((opt) => {
                    const active = settings.defaultSnoozeMinutes === opt.minutes;
                    return (
                      <TactilePressable
                        key={opt.minutes}
                        onPress={() =>
                          void updateSetting(
                            'defaultSnoozeMinutes',
                            opt.minutes as SnoozeDuration
                          )
                        }
                        scaleTo={0.96}
                        style={[
                          styles.segmentBtn,
                          {
                            backgroundColor: active
                              ? theme.primaryAccent
                              : theme.isDark
                              ? 'rgba(255, 255, 255, 0.06)'
                              : 'rgba(255, 255, 255, 0.5)',
                            borderColor: active
                              ? theme.primaryAccent
                              : theme.glassBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            { color: active ? '#FFFFFF' : theme.primaryText },
                          ]}
                        >
                          {opt.minutes}m
                        </Text>
                      </TactilePressable>
                    );
                  })}
                </View>
              </View>
            </GlassCard>
          </Animated.View>

          {/* About Puwali */}
          <Animated.View
            entering={FadeInDown.delay(200).duration(240)}
          >
            <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>
              About Puwali
            </Text>
            <GlassCard
              useBlur
              style={[
                styles.aboutCard,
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
              <BelloraLogo size={48} />
              <Text style={[styles.aboutName, { color: theme.primaryText }]}>
                Puwali
              </Text>
              <Text
                style={[styles.aboutTagline, { color: theme.primaryAccent }]}
              >
                Your time. Your reminders.
              </Text>
              <Text style={[styles.aboutMeta, { color: theme.secondaryText }]}>
                Version {appVersion} · Offline-first local reminders
              </Text>
              <View
                style={[
                  styles.creditPill,
                  {
                    backgroundColor: badgeBg,
                    borderColor: theme.glassBorder,
                  },
                ]}
              >
                <Text style={[styles.creditText, { color: theme.primaryText }]}>
                  Made with care by Dhiraj Gogoi.
                </Text>
              </View>

              <TactilePressable
                onPress={() =>
                  void Linking.openURL('https://my-portfolio-koew.vercel.app/')
                }
                scaleTo={0.97}
                style={[
                  styles.portfolioBtn,
                  {
                    borderColor: theme.glassBorder,
                    backgroundColor: theme.inputBackground,
                  },
                ]}
              >
                <Text
                  style={[styles.portfolioText, { color: theme.primaryAccent }]}
                >
                  Visit Portfolio
                </Text>
                <ExternalLink size={14} color={theme.primaryAccent} />
              </TactilePressable>
            </GlassCard>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>

      {/* Default Sound Bottom Sheet */}
      <BottomSheet
        visible={soundSheetOpen}
        onClose={() => setSoundSheetOpen(false)}
        title="Default Notification Sound"
      >
        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
          <SoundSelector
            selected={settings.defaultSound}
            onSelect={(soundId) => {
              void updateSetting('defaultSound', soundId);
            }}
          />
        </ScrollView>
      </BottomSheet>

      {/* Exact Alarm Explanation Sheet (Android 12+/14+) */}
      <BottomSheet
        visible={exactAlarmSheetOpen}
        onClose={() => setExactAlarmSheetOpen(false)}
        title="Exact Alarm Access"
      >
        <Text style={[styles.explainText, { color: theme.secondaryText }]}>
          Android 12+ requires special Alarms & Reminders permission to deliver
          time-critical medicine and bill reminders at the exact scheduled
          minute. Without it, Puwali falls back to best-effort scheduling,
          which the OS may delay slightly to save battery.
        </Text>
        <TactilePressable
          onPress={() => {
            setExactAlarmSheetOpen(false);
            void askExactAlarmPermission();
          }}
          style={[styles.primaryBtn, { backgroundColor: theme.primaryAccent }]}
        >
          <Text style={styles.primaryBtnText}>Open Exact Alarm Settings</Text>
        </TactilePressable>
      </BottomSheet>

      <GlassDialog
        visible={dialogMessage !== null}
        title="Notifications Disabled"
        message={dialogMessage ?? ''}
        tone="warning"
        onClose={() => setDialogMessage(null)}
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
    top: -40,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: 90,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    letterSpacing: -0.4,
    marginBottom: 18,
  },
  sectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
    marginTop: 6,
  },
  glassClip: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  groupCard: {
    marginBottom: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  },
  rowSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  actionPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
  },
  actionLink: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  rowDivider: {
    height: 1,
  },
  blockRow: {
    paddingVertical: 14,
    gap: 10,
  },
  inlineLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  segmentText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  aboutCard: {
    alignItems: 'center',
    padding: 24,
    gap: 6,
  },
  aboutName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    marginTop: 6,
  },
  aboutTagline: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13.5,
  },
  aboutMeta: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  creditPill: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  creditText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  portfolioBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  portfolioText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  explainText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },
  primaryBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});