import { View } from 'react-native';

import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type ProgressBarProps = {
  /** 0–100 */
  value: number;
  height?: number;
  trackColor?: string;
  fillColor?: string;
};

export function ProgressBar({
  value,
  height = 8,
  trackColor,
  fillColor,
}: ProgressBarProps) {
  const { colors, isDark } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={{
        height,
        borderRadius: radius.full,
        overflow: 'hidden',
        backgroundColor: trackColor ?? (isDark ? 'rgba(255,255,255,0.12)' : colors.border),
      }}
    >
      <View
        style={{
          width: `${clamped}%`,
          height: '100%',
          borderRadius: radius.full,
          backgroundColor: fillColor ?? siam.blue.DEFAULT,
        }}
      />
    </View>
  );
}
