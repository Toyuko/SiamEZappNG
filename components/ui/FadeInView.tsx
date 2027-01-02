import type { ReactNode } from 'react';
import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '../../lib/theme/motion';

type FadeInViewProps = {
  children: ReactNode;
  /** Delay before the entrance starts (ms) — use for staggering. */
  delay?: number;
  /** Entrance duration (ms). Defaults to `motion.heroEntrance`. */
  duration?: number;
  /** Vertical travel distance (px). Positive rises up, negative drops down. */
  distance?: number;
  /** Start slightly scaled for a subtle "pop". */
  scaleFrom?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Lightweight mount entrance (fade + rise + optional pop). Uses timing-based
 * shared values (rather than layout animations) so it behaves consistently on
 * both native and web. With Reduce Motion on it is a short fade only: no travel,
 * no scale, no stagger delay.
 */
export function FadeInView({
  children,
  delay = 0,
  duration = motion.heroEntrance,
  distance = 18,
  scaleFrom = 1,
  className,
  style,
}: FadeInViewProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const travel = reducedMotion ? 0 : distance;
  const startScale = reducedMotion ? 1 : scaleFrom;

  useEffect(() => {
    const timing = withTiming(1, {
      duration: reducedMotion ? motion.reducedMotionFade : duration,
      easing: Easing.out(Easing.cubic),
    });
    progress.value = reducedMotion ? timing : withDelay(delay, timing);
  }, [delay, duration, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * travel },
      { scale: startScale + (1 - startScale) * progress.value },
    ],
  }));

  return (
    <Animated.View className={className} style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}
