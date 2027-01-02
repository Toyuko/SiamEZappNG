import { View, type DimensionValue } from 'react-native';

import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/**
 * Static placeholder block. Deliberately not animated — a shimmer loop costs
 * frames and battery for content that usually arrives within a second.
 */
export function Skeleton({
  width = '100%',
  height = 14,
  rounded = radius.sm,
}: {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
}) {
  const { isDark } = useTheme();
  return (
    <View
      style={{
        width,
        height,
        borderRadius: rounded,
        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(6,43,120,0.07)',
      }}
    />
  );
}

/** Card-shaped skeleton used while lists load. */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.xl,
        padding: spacing.cardPadding,
        gap: spacing.stackSm,
      }}
    >
      <Skeleton width="60%" height={16} />
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} width={index === lines - 1 ? '40%' : '85%'} height={12} />
      ))}
    </View>
  );
}

export function SkeletonList({ count = 3, lines = 2 }: { count?: number; lines?: number }) {
  return (
    <View style={{ gap: spacing.stackMd }}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} lines={lines} />
      ))}
    </View>
  );
}
