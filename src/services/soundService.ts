import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { SOUND_MAP } from '../constants/sounds';
import { SoundId } from '../types/reminder';

let currentPlayer: AudioPlayer | null = null;

export async function stopSoundPreview(): Promise<void> {
  if (currentPlayer) {
    try {
      currentPlayer.pause();
      currentPlayer.remove();
    } catch {
      // Ignore cleanup errors
    }
    currentPlayer = null;
  }
}

export async function previewSound(soundId: SoundId): Promise<void> {
  await stopSoundPreview();
  const meta = SOUND_MAP[soundId];
  if (!meta || meta.previewModule === null) {
    return;
  }

  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
    const player = createAudioPlayer(meta.previewModule);
    currentPlayer = player;
    player.play();
  } catch {
    // Gracefully ignore preview playback errors on unsupported environments
  }
}

