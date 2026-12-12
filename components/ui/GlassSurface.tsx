import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../lib/theme/theme';
import { elevation, glassFill } from '../../lib/theme/tokens';

type GlassSurfaceProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Edge that gets the hairline border separating the surface from content. */
  edge?: 'top' | 'bottom' | 'none';
};

/** Blur strength for the iOS (pre-Liquid Glass) and web fallback; the skill allows 60–80. */
const BLUR_INTENSITY = 70;

/**
 * Reads iOS "Reduce Transparency". Android exposes no equivalent, and there the surface
 * is already a solid translucent fill rather than a blur.
 */
function useReduceTransparency(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') {
      return;
    }
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (active) setReduced(value);
      })
      .catch((error: unknown) => {
        // Keep the default (glass) if the setting cannot be read.
        console.warn('GlassSurface: could not read Reduce Transparency', error);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

/** Evaluated once: Liquid Glass availability does not change while the app runs. */
const liquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * Shared surface for chrome that floats over content (tab bar, sticky headers, floating
 * action bars, overlays on imagery). Screens use this and never call blur APIs directly.
 * Never use it behind body text, forms or list cards.
 *
 * Treatment, in order (siamez-ui skill §6):
 * 1. Reduce Transparency on → opaque `colors.card` + hairline.
 * 2. iOS with Liquid Glass → native `GlassView`.
 * 3. Other iOS, and web → `BlurView` over the translucent fill.
 * 4. Android → translucent fill + hairline + floating elevation, no real-time blur.
 */
export function GlassSurface({ children, style, edge = 'none' }: GlassSurfaceProps) {
  const { colors, isDark, resolvedTheme } = useTheme();
  const reduceTransparency = useReduceTransparency();

  const hairline: ViewStyle =
    edge === 'top'
      ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }
      : edge === 'bottom'
        ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
        : {};

  if (reduceTransparency) {
    return <View style={[{ backgroundColor: colors.card }, hairline, style]}>{children}</View>;
  }

  if (liquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme={isDark ? 'dark' : 'light'} style={[hairline, style]}>
        {children}
      </GlassView>
    );
  }

  const fill = glassFill[resolvedTheme];

  if (Platform.OS === 'ios' || Platform.OS === 'web') {
    return (
      <BlurView
        intensity={BLUR_INTENSITY}
        tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
        style={[{ backgroundColor: Platform.OS === 'web' ? fill : undefined, overflow: 'hidden' }, hairline, style]}
      >
        {children}
      </BlurView>
    );
  }

  return <View style={[{ backgroundColor: fill }, elevation.floating, hairline, style]}>{children}</View>;
}
