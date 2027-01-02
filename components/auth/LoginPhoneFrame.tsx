import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../lib/theme/theme';
import { deviceFrame, iconSize, spacing, textStyles } from '../../lib/theme/tokens';
import { Icon } from '../ui/Icon';

const STATUS_TIME = '3:05';

type LoginPhoneFrameProps = {
  children: ReactNode;
};

export function LoginPhoneFrame({ children }: LoginPhoneFrameProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const showOuterBezel = Platform.OS === 'web' && width >= 520;
  const phoneWidth = showOuterBezel ? Math.min(390, width - 48) : width;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: showOuterBezel ? deviceFrame.backdrop : colors.background, paddingTop: showOuterBezel ? spacing.section : 0 },
      ]}
    >
      <View
        style={[
          styles.phone,
          showOuterBezel && styles.phoneBezel,
          {
            backgroundColor: colors.background,
            width: showOuterBezel ? phoneWidth : '100%',
            maxWidth: showOuterBezel ? phoneWidth : undefined,
            paddingTop: showOuterBezel ? 0 : insets.top,
          },
        ]}
      >
        {showOuterBezel ? (
          <View style={[styles.statusBar, { backgroundColor: colors.background }]}>
            <Text style={[styles.statusTime, { color: colors.foreground }]}>{STATUS_TIME}</Text>
            <View style={styles.dynamicIsland} />
            <View style={styles.statusIcons}>
              <Icon name="cellular" size={iconSize.sm} color={colors.foreground} />
              <Icon name="wifi" size={iconSize.sm} color={colors.foreground} />
              <Icon name="battery-full" size={iconSize.md} color={colors.foreground} />
            </View>
          </View>
        ) : null}
        <View style={[styles.screenContent, { backgroundColor: colors.background }]}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  phone: {
    flex: 1,
    overflow: 'hidden',
  },
  phoneBezel: {
    borderRadius: 44,
    borderWidth: 3,
    borderColor: deviceFrame.bezel,
    maxHeight: '96%',
  },
  statusBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    position: 'relative',
  },
  statusTime: {
    ...textStyles.bodyStrong,
    minWidth: 48,
  },
  dynamicIsland: {
    position: 'absolute',
    alignSelf: 'center',
    left: '50%',
    marginLeft: -58,
    top: 10,
    width: 116,
    height: 32,
    borderRadius: 18,
    backgroundColor: deviceFrame.island,
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 64,
    justifyContent: 'flex-end',
  },
  screenContent: {
    flex: 1,
  },
});
