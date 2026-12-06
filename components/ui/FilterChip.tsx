import { Pressable, Text } from 'react-native';

import { radius, siam, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type FilterChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  compact?: boolean;
};

export function FilterChip({ label, selected = false, onPress, compact = false }: FilterChipProps) {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => ({
        opacity: pressed ? 0.85 : 1,
        paddingHorizontal: compact ? spacing.stackMd : spacing.standard,
        paddingVertical: compact ? 8 : 10,
        minHeight: compact ? 36 : 40,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: selected ? siam.blue.DEFAULT : colors.border,
        backgroundColor: selected
          ? siam.blue.DEFAULT
          : isDark
            ? colors.card
            : siam.blue.tint,
      })}
    >
      <Text
        style={{
          fontSize: compact ? 12 : 13,
          fontWeight: '600',
          color: selected ? '#FFFFFF' : colors.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
