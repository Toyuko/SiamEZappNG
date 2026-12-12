import { Text, View } from 'react-native';

import { statusColors, type StatusTone } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/** @deprecated alias kept for existing callers — prefer `StatusTone`. */
export type BadgeVariant = StatusTone;

type BadgeProps = {
  label: string;
  variant?: StatusTone;
  /** Smaller pill for dense rows. */
  compact?: boolean;
};

export function Badge({ label, variant = 'info', compact = false }: BadgeProps) {
  const { isDark } = useTheme();
  const tone = statusColors[variant] ?? statusColors.neutral;
  return (
    <View
      className="self-start rounded-full"
      style={{
        backgroundColor: isDark ? tone.bgDark : tone.bg,
        paddingHorizontal: compact ? 8 : 12,
        paddingVertical: compact ? 3 : 6,
      }}
    >
      <Text
        style={{
          fontSize: compact ? 11 : 12,
          fontWeight: '600',
          letterSpacing: 0.2,
          color: isDark ? tone.fgDark : tone.fg,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
