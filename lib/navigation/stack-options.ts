import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

import { fontFamilyForWeight, type TypographyLanguage } from '../theme/fonts';
import type { ThemeColors } from '../theme/theme';
import { textStyles } from '../theme/tokens';

type StackScreenOptions = Exclude<NonNullable<ComponentProps<typeof Stack.Screen>['options']>, (...args: never[]) => unknown>;

/**
 * Shared native-stack options for the root navigator (`app/_layout.tsx`).
 *
 * Transitions, the back gesture and the content background are platform-native for every
 * screen. The native header is themed here but stays off by default: most screens still draw
 * their branded `PageHeader`, and each screen turns the native header on (via
 * `<Stack.Screen options={{ headerShown: true, title }} />`) when it is refreshed in Phase 4.
 */
export function rootStackScreenOptions(colors: ThemeColors, language: TypographyLanguage): StackScreenOptions {
  const titleFont = fontFamilyForWeight('600', language);
  return {
    headerShown: false,
    animation: 'default',
    gestureEnabled: true,
    contentStyle: { backgroundColor: colors.background },
    headerTintColor: colors.primary,
    headerTitleStyle: {
      fontFamily: Platform.OS === 'web' ? undefined : titleFont,
      fontSize: textStyles.heading.fontSize,
      color: colors.foreground,
    },
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    // iOS: system chrome material under the header (Liquid Glass on iOS 26). Android: an
    // opaque surface — no real-time blur on scrolling chrome (siamez-ui skill §6).
    ...(Platform.OS === 'ios'
      ? { headerTransparent: true, headerBlurEffect: 'systemChromeMaterial' as const }
      : { headerStyle: { backgroundColor: colors.background } }),
  };
}
