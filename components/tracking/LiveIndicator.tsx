import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { onHero, spacing, textStyles } from '../../lib/theme/tokens';

/** The dot pulses a few times when the live link comes up, then rests (no infinite loops). */
const PULSE_CYCLES = 3;
const PULSE_HALF_MS = 700;

type LiveIndicatorProps = {
  active: boolean;
};

export function LiveIndicator({ active }: LiveIndicatorProps) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      pulse.setValue(1);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.35, duration: PULSE_HALF_MS, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: PULSE_HALF_MS, useNativeDriver: true }),
      ]),
      { iterations: PULSE_CYCLES },
    );
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!cancelled && !reduced) {
        animation.start();
      }
    });
    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [active, pulse]);

  if (!active) {
    return null;
  }

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={t('tracking.liveConnected')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.compact - 2 }}
    >
      <Animated.View
        style={{
          transform: [{ scale: pulse }],
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: colors.success,
        }}
      />
      <Text style={{ ...textStyles.caption, fontWeight: '600', color: onHero.textMuted }}>
        {t('tracking.liveLabel')}
      </Text>
    </View>
  );
}
