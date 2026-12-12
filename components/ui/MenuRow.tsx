import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { iconSize, iconWell, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { Icon, type IconName } from './Icon';

type MenuRowProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  /** Describes the result of pressing when the title alone does not. */
  accessibilityHint?: string;
  rightSlot?: ReactNode;
  showChevron?: boolean;
  danger?: boolean;
};

/** Pressed-state opacity for list rows. */
const PRESSED_OPACITY = 0.75;

/**
 * The shared list row (settings, menus, account links): icon well, title, optional
 * subtitle, and a chevron when pressable. Titles and subtitles wrap rather than truncate,
 * so Thai and large font scales never clip.
 */
export function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
  accessibilityHint,
  rightSlot,
  showChevron = true,
  danger = false,
}: MenuRowProps) {
  const { colors, isDark } = useTheme();
  const tone = danger ? colors.danger : colors.primary;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      disabled={!onPress}
    >
      {/* Pressed state via the children function, not a `style` function: on Android,
          NativeWind's Pressable interop drops style functions (seen on SDK 58, 2026-12-09). */}
      {({ pressed }) => (
        <View style={[styles.row, { opacity: pressed ? PRESSED_OPACITY : 1 }]}>
          <View style={[styles.well, { backgroundColor: isDark ? iconWell.dark : iconWell.light }]}>
            <Icon name={icon} size={iconSize.md} color={tone} />
          </View>
          <View style={styles.text}>
            <Text style={[textStyles.bodyStrong, { color: danger ? colors.danger : colors.foreground }]}>{title}</Text>
            {subtitle ? (
              <Text style={[textStyles.caption, styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>
            ) : null}
          </View>
          {rightSlot}
          {showChevron && onPress ? <Icon name="chevron-forward" size={iconSize.md} color={colors.muted} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
    minHeight: touchTarget,
    paddingVertical: spacing.small,
  },
  well: {
    width: touchTarget - spacing.micro,
    height: touchTarget - spacing.micro,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0 },
  subtitle: { marginTop: spacing.micro / 2 },
});
