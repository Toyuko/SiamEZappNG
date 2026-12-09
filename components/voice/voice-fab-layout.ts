import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../lib/theme/tokens';

/**
 * Tab bar height excluding the bottom safe-area inset, per platform:
 * - iOS: UITabBar is 49 pt; the iOS 26 Liquid Glass bar floats and is taller (62 pt, not yet
 *   measured on a device — see the Phase 3 checkpoint).
 * - Android: Material 3 bottom navigation is 80 dp.
 * - Web: the JS tab bar in `app/(tabs)/_layout.web.tsx`, which sets this height itself.
 */
export const VOICE_FAB_TAB_BAR_HEIGHT: number = Platform.select({
  ios: Platform.OS === 'ios' && isLiquidGlassAvailable() ? 62 : 49,
  android: 80,
  default: 78,
});

/** Inner bottom padding inside the tab bar (before safe-area inset). */
export const TAB_BAR_PADDING_BOTTOM = 12;

/** Visible FAB diameter */
export const VOICE_FAB_SIZE = 56;

/** Gap between FAB and tab bar top edge */
export const VOICE_FAB_MARGIN_ABOVE_TAB = 12;

/** Horizontal inset from screen edge (matches screen padding) */
export const VOICE_FAB_RIGHT_INSET = spacing.screenPaddingX;

/**
 * Extra bottom padding for scrollable tab content so the FAB does not cover CTAs.
 * Add to existing `paddingBottom` on main tab ScrollViews / FlatLists.
 */
export const VOICE_FAB_SCROLL_EXTRA = VOICE_FAB_SIZE + VOICE_FAB_MARGIN_ABOVE_TAB + 8;

/**
 * Full height of the tab bar, including the bottom safe-area inset.
 * Replaces `useBottomTabBarHeight` from `@react-navigation/bottom-tabs`, which expo-router no longer
 * depends on as of Expo SDK 56.
 */
export function useTabBarHeight(): number {
  const insets = useSafeAreaInsets();
  return VOICE_FAB_TAB_BAR_HEIGHT + insets.bottom;
}
