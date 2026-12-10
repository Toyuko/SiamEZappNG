import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { siam } from '../../lib/theme/tokens';

const LAUNCH_VIDEO = require('../../assets/launch-intro.mp4');

const FULL_EXIT_MS = 750;
const BRIEF_EXIT_MS = 500;
const BRIEF_EXIT_DELAY_MS = 380;
/** Safety cap: never hold the overlay longer than the clip (~12s), even if `playToEnd` never fires. */
const MAX_INTRO_MS = 12_000;

type LaunchAnimationProps = {
  /** App bootstrap (auth + fonts) is finished — play the reveal / exit sequence. */
  ready: boolean;
  /** Full intro video for login/guests; brief glimpse for returning signed-in users. */
  variant: 'full' | 'brief';
  onComplete: () => void;
};

/**
 * Cold-start overlay: plays the flying-elephant intro video, then fades out to
 * reveal the screen underneath (login or home). Returning signed-in users only
 * see a short glimpse before the fade so they are not held up on every launch.
 */
export function LaunchAnimation({ ready, variant, onComplete }: LaunchAnimationProps) {
  const isFull = variant === 'full';
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completedRef = useRef(false);
  const notifyComplete = useCallback(() => {
    if (completedRef.current) {
      return;
    }
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  const [videoEnded, setVideoEnded] = useState(false);
  const overlay = useSharedValue(1);
  const exitStarted = useRef(false);

  const player = useVideoPlayer(LAUNCH_VIDEO, (instance) => {
    instance.loop = false;
    // Browsers block unmuted autoplay without a user gesture; native plays with sound.
    instance.muted = Platform.OS === 'web';
    instance.play();
  });

  useEventListener(player, 'playToEnd', () => {
    setVideoEnded(true);
  });

  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error') {
      console.warn('[LaunchAnimation] intro video failed, skipping', error?.message);
      setVideoEnded(true);
    }
  });

  // On web, expo-video only binds to the <video> element once VideoView mounts, so the
  // play() in the setup callback is lost there. Re-issue it after mount (no-op on native).
  useEffect(() => {
    player.play();
  }, [player]);

  useEffect(() => {
    const timeout = setTimeout(() => setVideoEnded(true), MAX_INTRO_MS);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!isFull && ready) {
      player.pause();
    }
  }, [isFull, player, ready]);

  useEffect(() => {
    if (!ready || exitStarted.current) {
      return;
    }

    const canExit = isFull ? videoEnded : true;
    if (!canExit) {
      return;
    }

    exitStarted.current = true;

    const finish = (finished?: boolean) => {
      'worklet';
      if (finished === false) {
        return;
      }
      runOnJS(notifyComplete)();
    };

    const exitDelay = isFull ? 0 : BRIEF_EXIT_DELAY_MS;
    const exitDuration = isFull ? FULL_EXIT_MS : BRIEF_EXIT_MS;

    overlay.value = withDelay(
      exitDelay,
      withTiming(0, { duration: exitDuration, easing: Easing.inOut(Easing.cubic) }, finish),
    );
  }, [isFull, notifyComplete, overlay, ready, videoEnded]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlay.value,
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, overlayStyle]}
      pointerEvents={ready ? 'none' : 'auto'}
      accessibilityLabel="SiamEZ intro"
      accessibilityRole="image"
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        fullscreenOptions={{ enable: false }}
        allowsPictureInPicture={false}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: siam.blue.splash,
  },
});
