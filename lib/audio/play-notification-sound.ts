import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

export { EZ_NOTIFICATION_SOUND } from '../notifications/sounds';

// Same file the `ez-alerts` channel plays, so in-app cues and pushes sound alike.
const soundSource = require('../../assets/sounds/ez_trumpet.wav');

let player: AudioPlayer | null = null;
let audioModeReady = false;
let playInFlight: Promise<void> | null = null;

async function ensureAudioMode() {
  if (audioModeReady) {
    return;
  }
  await setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'mixWithOthers',
  });
  audioModeReady = true;
}

/**
 * Plays the short "EZ" elephant trumpet cue. Best-effort — never throws.
 * Safe to call from toast / push receive handlers on any platform.
 */
export function playNotificationSound() {
  if (playInFlight) {
    return playInFlight;
  }

  playInFlight = (async () => {
    try {
      await ensureAudioMode();

      if (!player) {
        player = createAudioPlayer(soundSource);
      } else {
        await player.seekTo(0);
      }

      player.play();
    } catch {
      // Sound is non-critical; ignore load/play failures (e.g. web restrictions).
    } finally {
      playInFlight = null;
    }
  })();

  return playInFlight;
}
