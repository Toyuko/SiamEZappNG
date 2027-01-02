import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { useTheme } from '../../lib/theme/theme';
import { iconSize, iconWell, radius, siam, spacing } from '../../lib/theme/tokens';

type TabBarIconProps = {
  focused: boolean;
  Icon: LucideIcon;
  /** Gold well for the primary Book action, matching the phone tab bar. */
  accent?: boolean;
};

/**
 * Tab icon with a tinted well when selected. Book stays in a yellow well on every screen.
 */
export function TabBarIcon({ focused, Icon, accent = false }: TabBarIconProps) {
  const { colors, isDark } = useTheme();
  const well = accent
    ? siam.yellow.DEFAULT
    : focused
      ? isDark
        ? iconWell.dark
        : iconWell.light
      : 'transparent';
  const color = accent ? siam.blue.navy : focused ? colors.primary : colors.mutedText;

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: iconSize.lg + spacing.compact,
        minHeight: 28,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.sm - 2,
        backgroundColor: well,
      }}
    >
      <Icon size={22} color={color} strokeWidth={focused || accent ? 2.1 : 1.75} />
    </View>
  );
}
