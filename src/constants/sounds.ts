import { SoundId } from '../types/reminder';

export interface SoundOption {
  id: SoundId;
  label: string;
  description: string;
  /** Filename bundled via expo-notifications plugin & Android raw resource */
  assetFilename: string | null;
  /** Android notification channel ID dedicated to this sound */
  androidChannelId: string;
  /** Android channel display name */
  androidChannelName: string;
  /** Static require for expo-audio preview playback */
  previewModule: number | null;
}

export const SOUNDS: SoundOption[] = [
  {
    id: 'default',
    label: 'Default',
    description: 'System notification tone',
    assetFilename: null,
    androidChannelId: 'puwali_default_v2',
    androidChannelName: 'Puwali Default Reminders',
    previewModule: require('../../assets/sounds/soft_bell.wav'),
  },
  {
    id: 'soft_bell',
    label: 'Soft Bell',
    description: 'Warm, gentle bell chime',
    assetFilename: 'soft_bell.wav',
    androidChannelId: 'puwali_soft_bell_v2',
    androidChannelName: 'Puwali Soft Bell',
    previewModule: require('../../assets/sounds/soft_bell.wav'),
  },
  {
    id: 'gentle_chime',
    label: 'Gentle Chime',
    description: 'Two-note airy chime',
    assetFilename: 'gentle_chime.wav',
    androidChannelId: 'puwali_gentle_chime_v2',
    androidChannelName: 'Puwali Gentle Chime',
    previewModule: require('../../assets/sounds/gentle_chime.wav'),
  },
  {
    id: 'morning_harp',
    label: 'Morning Harp',
    description: 'Warm rising harp arpeggio',
    assetFilename: 'morning_harp.wav',
    androidChannelId: 'puwali_morning_harp_v2',
    androidChannelName: 'Puwali Morning Harp',
    previewModule: require('../../assets/sounds/morning_harp.wav'),
  },
  {
    id: 'crystal_drop',
    label: 'Crystal Drop',
    description: 'Pure, bright droplet chime',
    assetFilename: 'crystal_drop.wav',
    androidChannelId: 'puwali_crystal_drop_v2',
    androidChannelName: 'Puwali Crystal Drop',
    previewModule: require('../../assets/sounds/crystal_drop.wav'),
  },
  {
    id: 'warm_marimba',
    label: 'Warm Marimba',
    description: 'Soft wooden two-note tap',
    assetFilename: 'warm_marimba.wav',
    androidChannelId: 'puwali_warm_marimba_v2',
    androidChannelName: 'Puwali Warm Marimba',
    previewModule: require('../../assets/sounds/warm_marimba.wav'),
  },
  {
    id: 'zen_gong',
    label: 'Zen Gong',
    description: 'Calm, resonant singing bowl',
    assetFilename: 'zen_gong.wav',
    androidChannelId: 'puwali_zen_gong_v2',
    androidChannelName: 'Puwali Zen Gong',
    previewModule: require('../../assets/sounds/zen_gong.wav'),
  },
  {
    id: 'digital_alert',
    label: 'Digital Alert',
    description: 'Crisp, modern two-pulse tone',
    assetFilename: 'digital_alert.wav',
    androidChannelId: 'puwali_digital_alert_v2',
    androidChannelName: 'Puwali Digital Alert',
    previewModule: require('../../assets/sounds/digital_alert.wav'),
  },
  {
    id: 'classic_bell',
    label: 'Classic Bell',
    description: 'Resonant classic reminder bell',
    assetFilename: 'classic_bell.wav',
    androidChannelId: 'puwali_classic_bell_v2',
    androidChannelName: 'Puwali Classic Bell',
    previewModule: require('../../assets/sounds/classic_bell.wav'),
  },
  {
    id: 'silent',
    label: 'Silent',
    description: 'Visual notification without sound',
    assetFilename: null,
    androidChannelId: 'puwali_silent_v2',
    androidChannelName: 'Puwali Silent Reminders',
    previewModule: null,
  },
];

export const SOUND_MAP: Record<SoundId, SoundOption> = SOUNDS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SoundId, SoundOption>
);

export const SNOOZE_OPTIONS: Array<{ minutes: 5 | 10 | 15 | 30; label: string }> = [
  { minutes: 5, label: '5 minutes' },
  { minutes: 10, label: '10 minutes' },
  { minutes: 15, label: '15 minutes' },
  { minutes: 30, label: '30 minutes' },
];

