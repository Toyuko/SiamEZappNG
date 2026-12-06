import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FRAME_BG = '#111827';
const AUTH_PAGE_LIGHT = '#F7F9FC';
const AUTH_FOREGROUND = '#102A5E';
const STATUS_TIME = '3:05';

type LoginPhoneFrameProps = {
  children: ReactNode;
};

export function LoginPhoneFrame({ children }: LoginPhoneFrameProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const showOuterBezel = Platform.OS === 'web' && width >= 520;
  const phoneWidth = showOuterBezel ? Math.min(390, width - 48) : width;
  const screenBg = AUTH_PAGE_LIGHT;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: showOuterBezel ? FRAME_BG : screenBg, paddingTop: showOuterBezel ? 24 : 0 },
      ]}
    >
      <View
        style={[
          styles.phone,
          showOuterBezel && styles.phoneBezel,
          {
            backgroundColor: screenBg,
            width: showOuterBezel ? phoneWidth : '100%',
            maxWidth: showOuterBezel ? phoneWidth : undefined,
            paddingTop: showOuterBezel ? 0 : insets.top,
          },
        ]}
      >
        {showOuterBezel ? (
          <View style={[styles.statusBar, { backgroundColor: screenBg }]}>
            <Text style={[styles.statusTime, { color: AUTH_FOREGROUND }]}>{STATUS_TIME}</Text>
            <View style={[styles.dynamicIsland, { backgroundColor: '#000000' }]} />
            <View style={styles.statusIcons}>
              <Ionicons name="cellular" size={16} color={AUTH_FOREGROUND} />
              <Ionicons name="wifi" size={16} color={AUTH_FOREGROUND} />
              <Ionicons name="battery-full" size={18} color={AUTH_FOREGROUND} />
            </View>
          </View>
        ) : null}
        <View style={[styles.screenContent, { backgroundColor: screenBg }]}>{children}</View>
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
    borderColor: '#1f2937',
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
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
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
    backgroundColor: '#000000',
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
