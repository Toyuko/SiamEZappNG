import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '../../lib/theme/motion';
import {
  accentForeground,
  brandGradient,
  goldGradient,
  radius,
  siam,
  surfaces,
  textStyles,
} from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/**
 * - primary: blue, the default action
 * - accent: gold, the single conversion action on a screen (Book / Confirm / Pay)
 * - secondary: outlined
 * - ghost: text-only, low emphasis
 * - danger: destructive (outlined red)
 */
export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Overrides the size preset when a taller touch target is needed. */
  minHeight?: number;
  rounded?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
  /** Leading icon rendered before the label. */
  icon?: ReactNode;
  /** Use a vivid gradient fill (blue for primary, gold for accent). */
  gradient?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  accessibilityHint?: string;
  onPress?: () => void;
  children?: ReactNode;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SIZE_STYLES: Record<ButtonSize, { minHeight: number; paddingHorizontal: number; paddingVertical: number; fontSize: number }> = {
  sm: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 8, fontSize: 14 },
  md: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15 },
  lg: { minHeight: 52, paddingHorizontal: 20, paddingVertical: 14, fontSize: 16 },
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  minHeight,
  rounded = true,
  fullWidth = true,
  disabled = false,
  loading = false,
  icon,
  gradient = false,
  backgroundColor,
  borderColor,
  textColor,
  accessibilityHint,
  onPress,
  children,
}: ButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const onPressIn = useCallback(() => {
    scale.value = withTiming(motion.buttonPressScale, { duration: motion.buttonPress });
  }, [scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: motion.buttonPress + 40 });
  }, [scale]);

  const isDisabled = disabled || loading;
  const borderRadius = rounded ? radius.button : radius.md;

  const defaultBackground =
    variant === 'primary'
      ? colors.primary
      : variant === 'accent'
        ? siam.yellow.DEFAULT
        : variant === 'ghost'
          ? 'transparent'
          : colors.card;
  const defaultTextColor =
    variant === 'primary'
      ? surfaces.white
      : variant === 'accent'
        ? accentForeground
        : variant === 'danger'
          ? colors.danger
          : colors.primary;
  const defaultBorderColor = variant === 'danger' ? colors.danger : colors.primary;

  const resolvedBackgroundColor = backgroundColor ?? defaultBackground;
  const resolvedBorderColor = borderColor ?? defaultBorderColor;
  const resolvedTextColor = textColor ?? defaultTextColor;
  const resolvedBorderWidth = borderColor
    ? 1
    : variant === 'secondary' || variant === 'danger'
      ? 1
      : 0;

  const useGradient = gradient && (variant === 'primary' || variant === 'accent');
  const gradientColors = variant === 'accent' ? goldGradient : brandGradient;

  const preset = SIZE_STYLES[size];
  const sizeStyle = {
    minHeight: minHeight ?? preset.minHeight,
    minWidth: 48,
    paddingHorizontal: preset.paddingHorizontal,
    paddingVertical: preset.paddingVertical,
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      {...(label ? { accessibilityLabel: label } : {})}
      {...(accessibilityHint ? { accessibilityHint } : {})}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        animatedStyle,
        sizeStyle,
        {
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          borderRadius,
          opacity: disabled && !loading ? 0.55 : 1,
          ...(fullWidth ? { width: '100%' } : { alignSelf: 'flex-start' }),
          ...(useGradient
            ? {}
            : {
                backgroundColor: resolvedBackgroundColor,
                borderColor: resolvedBorderColor,
                borderWidth: resolvedBorderWidth,
              }),
        },
      ]}
    >
      {useGradient ? (
        <LinearGradient
          colors={[...gradientColors.colors]}
          start={gradientColors.start}
          end={gradientColors.end}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator color={resolvedTextColor} />
      ) : (
        children ?? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {icon}
            <Text
              style={{
                flexShrink: 1,
                textAlign: 'center',
                fontSize: preset.fontSize,
                fontWeight: textStyles.bodyStrong.fontWeight,
                color: resolvedTextColor,
              }}
            >
              {label}
            </Text>
          </View>
        )
      )}
    </AnimatedPressable>
  );
}
