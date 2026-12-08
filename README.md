# Puwali

**Your time. Your reminders.**

Puwali is an offline-first personal reminder application built with **React Native**, **Expo (SDK 58)**, **Expo Router**, **TypeScript**, **expo-sqlite**, and **expo-notifications**. It is designed for everyday reliability—especially recurring medicine schedules, daily habits, monthly bills, yearly occasions, and one-time tasks—with a clean Light and Midnight Glass UI.

---

## Features

- **Offline-First Local Storage**: All reminders, completion/snooze history, scheduled notification IDs, and app preferences persist locally in SQLite (`expo-sqlite`) with versioned migrations. No account, backend, or internet connection required.
- **Flexible Reminder Types**:
  - **Medicine**: Multiple daily time slots (e.g., 8:00 AM, 2:00 PM, 9:00 PM), optional dosage/instructions, and optional start/end dates.
  - **Daily**: Single or multiple daily time slots.
  - **Weekly**: Selectable weekday pills (`Sun`–`Sat`).
  - **Monthly**: Specific day of the month (`1`–`31`) or **Last day of month** (handles short months and leap years).
  - **Yearly**: Month and day selection (handles Feb 29 on non-leap years).
  - **One-Time**: Specific date and time via a custom scrollable wheel time picker and 7-column calendar sheet.
  - **Custom**: Repeat every *N* days.
- **Local Notifications & Sounds**:
  - Dedicated Android 8+ notification channels (`puwali_*_v2`) per sound profile.
  - 10 sound options: `Default`, `Soft Bell`, `Gentle Chime`, `Morning Harp`, `Crystal Drop`, `Warm Marimba`, `Zen Gong`, `Digital Alert`, `Classic Bell`, and `Silent`, with in-app audio previews via `expo-audio`.
  - Interactive notification actions (**Done** / **Taken** and **Snooze** for 5, 10, 15, or 30 minutes).
  - **Follow-up Every 2 Min** (configurable in Settings): pre-schedules up to 5 follow-up alerts (`+2m` intervals) until the reminder is marked **Done** / **Taken** or **Snoozed**.
  - Android 12+ Exact Alarm permission handling (`alarmClock` delivery when granted, `bestEffort` fallback when unavailable) and Battery Optimization shortcut in Settings.
- **Polished UI & UX**:
  - Light theme by default with **Dark (Midnight Glass)** and **System** appearance options.
  - Floating glass pill tab bar (`Today`, `Reminders`, `Settings`) with a detached `+` Add Reminder button.
  - Custom animated `BottomSheet` and `GlassDialog` popups (Reanimated), haptic feedback (`expo-haptics`), and `Inter` typography.

---

## Tech Stack

- **Framework**: React Native `0.88.1` + Expo SDK `~58.1.1` + Expo Router `~58.0.34`
- **Language**: TypeScript `~6.0.3`
- **Database**: `expo-sqlite`
- **Notifications & Audio**: `expo-notifications`, `expo-audio`
- **UI & Animation**: `react-native-reanimated`, `react-native-gesture-handler`, `expo-blur`, `expo-linear-gradient`, `react-native-svg`, `lucide-react-native`, `@expo-google-fonts/inter`

---

## Project Structure

```text
app/
  _layout.tsx               # Root Stack, font loading, SplashScreen, BelloraProvider
  (tabs)/
    _layout.tsx             # FloatingTabBar + startup Exact Alarm explanation sheet
    index.tsx               # Today dashboard (greeting, stats, Upcoming & Completed)
    reminders.tsx           # All reminders list, search, category filters, toggles
    settings.tsx            # Sounds, permissions, theme, 12h/24h, snooze, About Puwali
  reminders/
    create.tsx              # Create / Edit reminder flow
    [id].tsx                # Reminder details & completion/snooze history
assets/
  icon.png, splash-icon.png, android-icon-*.png, favicon.png
  sounds/                   # 8 bundled .wav notification sounds (22.05 kHz mono)
plugins/
  withKeepRawSounds.js      # Keeps res/raw/*.wav when Android shrinkResources=true
src/
  components/               # BelloraLogo, BottomSheet, CategoryIcon, CategorySelector,
                            # DatePickerModal, EmptyState, FloatingTabBar, GlassCard,
                            # GlassDialog, ReminderCard, SoundSelector, TactilePressable,
                            # TimePickerModal
  constants/                # categories.ts, colors.ts, sounds.ts
  context/                  # BelloraContext.tsx
  database/                 # database.ts, migrations.ts, reminderRepository.ts,
                            # settingsRepository.ts
  hooks/                    # useNotifications.ts, useReminders.ts, useTheme.ts
  notifications/            # notificationActions.ts, notificationChannels.ts,
                            # notificationPermissions.ts, notificationScheduler.ts,
                            # notificationService.ts
  services/                 # reminderService.ts, soundService.ts
  types/                    # reminder.ts
  utils/                    # dateUtils.ts, recurrenceUtils.ts, timeUtils.ts
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run in Development

```bash
npx expo start
```

> **Note**: Expo Go does not bundle custom native `.wav` notification sounds or Android `res/raw/` resources. To test custom notification sounds and Android exact alarms, create a development or release build.

### 3. Typecheck

```bash
npx tsc --noEmit
```

---

## Building the Android APK

### Option A: Local Release APK (`arm64-v8a`)

```bash
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease --no-daemon --max-workers=2 -Dorg.gradle.jvmargs="-Xmx1536m -XX:MaxMetaspaceSize=384m"
```

The built APK is output to:

```text
android/app/build/outputs/apk/release/app-release.apk
```

Install onto a connected Android device via ADB:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

### Option B: Expo EAS Build

Configured in `eas.json` with `development`, `preview`, and `production` APK profiles:

```bash
npx eas-cli@latest build --profile preview --platform android
```

---

## Author

Made with care by **Dhiraj Gogoi** · [Portfolio](https://my-portfolio-koew.vercel.app/)

