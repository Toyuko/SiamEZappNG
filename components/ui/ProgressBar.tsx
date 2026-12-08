import { View } from 'react-native';

import { radius } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type ProgressBarProps = {
  /** 0–1 */
  value: number;
  color?: string;
  height?: number;
  accessibilityLabel?: string;
};

export function ProgressBar({ value, color, height = 6, accessibilityLabel }: ProgressBarProps) {
  const { colors, isDark } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{
        height,
        borderRadius: radius.full,
        overflow: 'hidden',
        backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(6,43,120,0.08)',
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          borderRadius: radius.full,
          backgroundColor: color ?? colors.primary,
        }}
      />
    </View>
  );
}
