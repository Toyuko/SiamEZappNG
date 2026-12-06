import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { brandGradient, radius, shadows, siam, spacing } from '../../lib/theme/tokens';
import { FacebookIcon, GoogleIcon, LineIcon } from './SocialProviderIcons';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');

/**
 * Auth screens always use the light SiamEZ brand palette (white / soft grey /
 * navy typography) so login stays premium and consistent regardless of system theme.
 */
export function useAuthColors() {
  const brandColors = {
    background: '#F7F9FC',
    foreground: '#102A5E',
    card: '#FFFFFF',
    cardForeground: '#102A5E',
    text: '#102A5E',
    primary: siam.blue.DEFAULT,
    mutedText: '#60789C',
    muted: '#60789C',
    border: '#DCE6F8',
    danger: '#DC2626',
    success: '#16A34A',
    warning: '#F59E0B',
    headerBg: '#FFFFFF',
    headerBorder: '#DCE6F8',
    headerText: '#102A5E',
    headerTextMuted: '#60789C',
  } as const;

  return {
    colors: brandColors,
    isLight: true,
    pageBackground: '#F7F9FC',
    inputFill: '#F1F4F9',
    inputFillFocused: '#FFFFFF',
    surfaceMuted: '#EEF2F8',
  };
}

/** The SiamEZ brand logo at a restrained, premium size. */
export function AuthLogo({ size = 56 }: { size?: number }) {
  return (
    <Image
      source={LOGO}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      resizeMode="contain"
      accessibilityLabel="SiamEZ logo"
    />
  );
}

type AuthFieldProps = TextInputProps & {
  label: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightElement?: ReactNode;
  error?: string | null;
};

/** Labeled soft-fill input with focus ring, optional icon, and error state. */
export function AuthField({
  label,
  leftIcon,
  rightElement,
  error,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: AuthFieldProps) {
  const { colors, inputFill, inputFillFocused } = useAuthColors();
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  return (
    <View style={{ marginBottom: spacing.stackMd }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          letterSpacing: 0.1,
          color: colors.foreground,
          marginBottom: 8,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          minHeight: 52,
          borderRadius: radius.md,
          backgroundColor: focused ? inputFillFocused : inputFill,
          borderWidth: 1.5,
          borderColor: hasError ? colors.danger : focused ? colors.primary : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
        }}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={hasError ? colors.danger : focused ? colors.primary : colors.muted}
            style={{ marginRight: 10 }}
          />
        ) : null}
        <TextInput
          placeholderTextColor={colors.muted}
          style={[
            {
              flex: 1,
              minHeight: 52,
              paddingVertical: 12,
              paddingRight: rightElement ? 8 : 0,
              fontSize: 15,
              fontWeight: '500',
              color: colors.foreground,
            },
            style,
          ]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...inputProps}
        />
        {rightElement ? <View style={{ marginLeft: 4 }}>{rightElement}</View> : null}
      </View>
      {hasError ? (
        <Animated.Text
          entering={FadeInDown.duration(180)}
          exiting={FadeOutUp.duration(120)}
          style={{ marginTop: 6, fontSize: 12, fontWeight: '500', color: colors.danger }}
        >
          {error}
        </Animated.Text>
      ) : null}
    </View>
  );
}

/** Compact "or continue with email" divider. */
export function OrDivider({ label }: { label: string }) {
  const { colors } = useAuthColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: spacing.stackMd }}>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
      <Text style={{ fontSize: 12, fontWeight: '500', color: colors.muted, letterSpacing: 0.2 }}>{label}</Text>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
    </View>
  );
}

type SocialKind = 'google' | 'google-outline' | 'facebook' | 'line' | 'guest';

/** Full-width social auth button — outline style with official provider icons. */
export function SocialButton({
  label,
  onPress,
  kind,
  loading,
}: {
  label: string;
  onPress: () => void;
  kind: SocialKind;
  loading?: boolean;
}) {
  const { colors, isLight } = useAuthColors();
  const isGuest = kind === 'guest';
  const surface = isLight ? '#FFFFFF' : colors.card;
  const border = isLight ? '#E2E8F2' : colors.border;

  return (
    <View style={{ width: '100%', marginBottom: 10 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: loading, busy: loading }}
        disabled={loading}
        onPress={onPress}
        style={({ pressed }) => ({
          width: '100%',
          opacity: loading ? 0.7 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !loading ? 0.985 : 1 }],
        })}
      >
        <View
          style={{
            width: '100%',
            height: 50,
            borderRadius: radius.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: surface,
            borderColor: isGuest ? colors.primary : border,
            borderWidth: isGuest ? 1.5 : 1,
            paddingHorizontal: 16,
            ...(isLight && !isGuest ? shadows.cardLight : {}),
          }}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <View style={styles.socialIconSlot}>
                {kind === 'google' || kind === 'google-outline' ? <GoogleIcon size={20} /> : null}
                {kind === 'line' ? <LineIcon size={20} /> : null}
                {kind === 'facebook' ? <FacebookIcon size={20} /> : null}
                {kind === 'guest' ? (
                  <Ionicons name="person-outline" size={18} color={colors.primary} />
                ) : null}
              </View>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: isGuest ? colors.primary : colors.foreground,
                  letterSpacing: -0.1,
                }}
              >
                {label}
              </Text>
            </>
          )}
        </View>
      </Pressable>
    </View>
  );
}

/** Primary brand Sign In / Create account button. */
export function AuthSubmitButton({
  label,
  onPress,
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const isDisabled = Boolean(loading || disabled);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        width: '100%',
        marginTop: 4,
        opacity: isDisabled ? 0.55 : pressed ? 0.92 : 1,
        transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
      })}
    >
      <LinearGradient
        colors={[...brandGradient.colors]}
        start={brandGradient.start}
        end={brandGradient.end}
        style={{
          width: '100%',
          height: 52,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.2 }}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

/** Outlined secondary action — clearer than plain text, still below Sign In. */
export function AuthSecondaryAction({
  label,
  onPress,
  icon = 'person-outline',
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, isLight } = useAuthColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: '100%',
        marginTop: spacing.stackMd,
        opacity: pressed ? 0.88 : 1,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <View
        style={{
          width: '100%',
          height: 50,
          borderRadius: radius.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: isLight ? siam.blue.tint : colors.card,
          borderWidth: 1.5,
          borderColor: colors.primary,
          paddingHorizontal: 16,
        }}
      >
        <Ionicons name={icon} size={18} color={colors.primary} />
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.primary, letterSpacing: -0.1 }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** "Don't have an account? Create account" style footer link. */
export function AuthSwitchLink({
  prompt,
  actionLabel,
  onPress,
}: {
  prompt: string;
  actionLabel: string;
  onPress: () => void;
}) {
  const { colors } = useAuthColors();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: spacing.standard }}>
      <Text style={{ fontSize: 14, color: colors.muted }}>{prompt} </Text>
      <Pressable accessibilityRole="link" onPress={onPress} hitSlop={6}>
        <Text style={{ fontSize: 14, color: colors.primary, fontWeight: '700' }}>{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

/** Inline animated auth error banner. */
export function AuthErrorBanner({ message }: { message: string | null }) {
  const { colors, isLight } = useAuthColors();
  if (!message) {
    return null;
  }
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutUp.duration(160)}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginBottom: spacing.stackMd,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: radius.md,
        backgroundColor: isLight ? '#FEF2F2' : 'rgba(248,113,113,0.12)',
        borderWidth: 1,
        borderColor: isLight ? '#FECACA' : 'rgba(248,113,113,0.28)',
      }}
    >
      <Ionicons name="alert-circle" size={18} color={colors.danger} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500', color: colors.danger }}>{message}</Text>
    </Animated.View>
  );
}

/** Compact EN / TH language pill for auth headers. */
export function AuthLanguageToggle() {
  const { colors, isLight, surfaceMuted } = useAuthColors();
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const langs = [
    { code: 'en' as const, label: 'EN' },
    { code: 'th' as const, label: 'TH' },
  ];

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 34,
        padding: 3,
        borderRadius: radius.full,
        backgroundColor: surfaceMuted,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: isLight ? '#DCE3EF' : colors.border,
      }}
    >
      {langs.map(({ code, label }) => {
        const selected = language === code;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{
              minWidth: 36,
              height: 28,
              paddingHorizontal: 10,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? siam.blue.DEFAULT : 'transparent',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: selected ? '#FFFFFF' : colors.muted,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Soft decorative wash behind auth content. */
export function AuthBackgroundAccent() {
  const { isLight } = useAuthColors();
  if (!isLight) {
    return null;
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#E8F0FF', '#F7F9FC', '#F7F9FC']}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={{
          position: 'absolute',
          top: -80,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: 'rgba(255, 213, 0, 0.08)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 120,
          left: -90,
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: 'rgba(6, 71, 199, 0.05)',
        }}
      />
    </View>
  );
}

/** @deprecated Kept for signup/demo surfaces still importing these helpers. */
export function AuthDemoHint({ children }: { children: ReactNode }) {
  const { colors } = useAuthColors();
  return (
    <Text style={{ textAlign: 'center', fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 16 }}>
      {children}
    </Text>
  );
}

/** @deprecated Kept for signup/demo surfaces still importing these helpers. */
export function AuthDemoButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useAuthColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <View
        style={{
          minHeight: 44,
          paddingHorizontal: 18,
          borderRadius: radius.button,
          borderWidth: 1.5,
          borderColor: colors.primary,
          backgroundColor: colors.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.primary }}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  socialIconSlot: {
    position: 'absolute',
    left: 16,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
