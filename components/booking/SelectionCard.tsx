import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { radius, surfaces } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type SelectionCardProps = {
  label: string;
  description?: string;
  selected?: boolean;
  onPress: () => void;
  compact?: boolean;
  /** Stretch equally in a horizontal row */
  fill?: boolean;
};

export function SelectionCard({
  label,
  description,
  selected = false,
  onPress,
  compact = false,
  fill = false,
}: SelectionCardProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{
        flex: fill ? 1 : undefined,
        minHeight: compact ? 48 : 72,
        borderRadius: radius.xl,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? `${colors.primary}12` : colors.card,
        paddingHorizontal: 14,
        paddingVertical: compact ? 12 : 14,
        position: 'relative',
      }}
    >
      {selected ? (
        <View
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Check size={12} strokeWidth={3} color={surfaces.white} accessible={false} />
        </View>
      ) : null}
      <Text
        style={{
          color: colors.text,
          fontSize: 15,
          fontWeight: '700',
          paddingRight: selected ? 24 : 0,
        }}
      >
        {label}
      </Text>
      {description ? (
        <Text style={{ color: colors.mutedText, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
          {description}
        </Text>
      ) : null}
    </Pressable>
  );
}
