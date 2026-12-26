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

import { selectionHaptic } from '../../lib/haptics';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import {
  authWash,
  brandGradient,
  elevation,
  iconSize,
  iconWell,
  inputFill as inputFillTokens,
  radius,
  shadows,
  siam,
  spacing,
  statusColors,
  surfaces,
  textStyles,
  touchTarget,
} from '../../lib/theme/tokens';
import { Icon, type IconName } from '../ui/Icon';
import { FacebookIcon, GoogleIcon, LineIcon } from './SocialProviderIcons';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');
const FIELD_HEIGHT = 52;
export const AUTH_CARD_MAX_WIDTH = 440;

/**
 * Auth screens always use the light SiamEZ brand palette so login stays
 * consistent with the approved screenshot UI regardless of system theme.
 */
export function useAuthColors() {
  const brandColors = {
    background: surfaces.background,
    foreground: surfaces.textPrimary,
    card: surfaces.card,
    cardForeground: surfaces.textPrimary,
    text: surfaces.textPrimary,
    primary: siam.blue.DEFAULT,
    mutedText: siam.gray.DEFAULT,
    muted: siam.gray.DEFAULT,
    border: surfaces.border,
    danger: surfaces.error,
    success: surfaces.success,
    warning: surfaces.warning,
    headerBg: surfaces.card,
    headerBorder: surfaces.border,
    headerText: surfaces.textPrimary,
    headerTextMuted: siam.gray.DEFAULT,
    link: siam.blue.DEFAULT,
  } as const;

  return {
    colors: brandColors,
    isLight: true,
    pageBackground: surfaces.background,
    inputFill: authWash.input,
    inputFillFocused: surfaces.card,
    surfaceMuted: inputFillTokens.light,
  };
}

export function AuthBrandHeader() {
  const { colors } = useAuthColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.section,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.small }}>
        <AuthLogo size={44} />
        <Text style={{ ...textStyles.title, color: colors.foreground }}>SiamEZ</Text>
      </View>
      <AuthLanguageToggle />
    </View>
  );
}

export function AuthHeroCopy({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors } = useAuthColors();
  return (
    <View>
      <Text accessibilityRole="header" style={{ ...textStyles.display, color: colors.foreground }}>
        {title}
      </Text>
      <Text style={{ marginTop: spacing.compact, ...textStyles.heading, color: colors.link }}>{t('auth.tagline')}</Text>
      <Text style={{ marginTop: spacing.compact, marginBottom: spacing.section, ...textStyles.body, color: colors.muted }}>
        {subtitle}
      </Text>
    </View>
  );
}

export function AuthPasswordToggle({
  visible,
  onToggle,
  showLabel,
  hideLabel,
}: {
  visible: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
}) {
  const { colors } = useAuthColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? hideLabel : showLabel}
      hitSlop={10}
      onPress={onToggle}
    >
      <Icon name={visible ? 'eye-off-outline' : 'eye-outline'} size={iconSize.md} color={colors.muted} />
    </Pressable>
  );
}

export function AuthLogo({ size = 44 }: { size?: number }) {
  return (
    <Image
      source={LOGO}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      resizeMode="contain"
      accessibilityLabel="SiamEZ logo"
    />
  );
}

export function AuthCard({ children }: { children: ReactNode }) {
  const { colors } = useAuthColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        elevation.raised,
      ]}
    >
      {children}
    </View>
  );
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors } = useAuthColors();
  return (
    <View style={styles.heading}>
      <AuthLogo size={72} />
      <Text accessibilityRole="header" style={[textStyles.title, styles.centered, { color: colors.foreground }]}>
        {title}
      </Text>
      <Text style={[textStyles.body, styles.centered, { color: colors.muted }]}>{subtitle}</Text>
    </View>
  );
}

type AuthFieldProps = TextInputProps & {
  label: string;
  leftIcon?: IconName;
  rightElement?: ReactNode;
  error?: string | null;
};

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
      <Text style={{ ...textStyles.label, color: colors.foreground, marginBottom: spacing.compact }}>{label}</Text>
      <View
        style={{
          minHeight: FIELD_HEIGHT,
          borderRadius: radius.md,
          backgroundColor: focused ? inputFillFocused : inputFill,
          borderWidth: 1.5,
          borderColor: hasError ? colors.danger : focused ? colors.primary : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.cardPaddingCompact,
        }}
      >
        {leftIcon ? (
          <Icon
            name={leftIcon}
            size={iconSize.sm}
            color={hasError ? colors.danger : focused ? colors.primary : colors.muted}
            style={{ marginRight: spacing.compact }}
          />
        ) : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          style={[
            {
              flex: 1,
              minHeight: FIELD_HEIGHT,
              paddingVertical: spacing.small,
              paddingRight: rightElement ? spacing.compact : 0,
              ...textStyles.body,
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
        {rightElement ? <View style={{ marginLeft: spacing.micro }}>{rightElement}</View> : null}
      </View>
      {hasError ? (
        <Animated.Text
          entering={FadeInDown.duration(180)}
          exiting={FadeOutUp.duration(120)}
          style={{ marginTop: spacing.compact, ...textStyles.caption, fontWeight: '500', color: colors.danger }}
        >
          {error}
        </Animated.Text>
      ) : null}
    </View>
  );
}

export function OrDivider({ label }: { label: string }) {
  const { colors } = useAuthColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.small, marginVertical: spacing.stackMd }}>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
      <Text style={{ ...textStyles.caption, fontWeight: '500', color: colors.muted }}>{label}</Text>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
    </View>
  );
}

type SocialKind = 'google' | 'google-outline' | 'facebook' | 'line' | 'guest';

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
  const { colors } = useAuthColors();
  const isGuest = kind === 'guest';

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
            minHeight: FIELD_HEIGHT,
            borderRadius: radius.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.card,
            borderColor: isGuest ? colors.primary : authWash.socialBorder,
            borderWidth: isGuest ? 1.5 : 1,
            paddingHorizontal: spacing.standard,
            ...shadows.cardLight,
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
                {kind === 'guest' ? <Icon name="person-outline" size={iconSize.sm} color={colors.primary} /> : null}
              </View>
              <Text style={{ ...textStyles.bodyStrong, color: isGuest ? colors.primary : colors.foreground }}>
                {label}
              </Text>
            </>
          )}
        </View>
      </Pressable>
    </View>
  );
}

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
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        width: '100%',
        marginTop: spacing.micro,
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
          minHeight: FIELD_HEIGHT,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {loading ? (
          <ActivityIndicator color={surfaces.white} />
        ) : (
          <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', color: surfaces.white }}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function AuthSecondaryAction({
  label,
  onPress,
  icon = 'person-outline',
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
}) {
  const { colors } = useAuthColors();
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
          minHeight: FIELD_HEIGHT,
          borderRadius: radius.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.compact,
          backgroundColor: siam.blue.tint,
          borderWidth: 1.5,
          borderColor: colors.primary,
          paddingHorizontal: spacing.standard,
        }}
      >
        <Icon name={icon} size={iconSize.sm} color={colors.primary} />
        <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', color: colors.primary }}>{label}</Text>
      </View>
    </Pressable>
  );
}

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
      <Text style={{ ...textStyles.body, color: colors.muted }}>{prompt} </Text>
      <Pressable accessibilityRole="link" accessibilityLabel={actionLabel} onPress={onPress} hitSlop={spacing.compact}>
        <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', color: colors.primary }}>{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

export function AuthErrorBanner({ message }: { message: string | null }) {
  const { colors } = useAuthColors();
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
        gap: spacing.compact,
        marginBottom: spacing.stackMd,
        paddingHorizontal: spacing.cardPaddingCompact,
        paddingVertical: spacing.small,
        borderRadius: radius.md,
        backgroundColor: statusColors.error.bg,
        borderWidth: 1,
        borderColor: statusColors.error.fgDark,
      }}
    >
      <Icon name="information-circle-outline" size={iconSize.sm} color={colors.danger} />
      <Text style={{ flex: 1, ...textStyles.caption, fontWeight: '500', color: colors.danger }}>{message}</Text>
    </Animated.View>
  );
}

export function AuthLanguageToggle() {
  const { colors, surfaceMuted } = useAuthColors();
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
        borderColor: authWash.toggleBorder,
      }}
    >
      {langs.map(({ code, label }) => {
        const selected = language === code;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="button"
            accessibilityLabel={label}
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
            <Text style={{ ...textStyles.caption, fontWeight: '700', color: selected ? surfaces.white : colors.muted }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AuthBackgroundAccent() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[authWash.top, surfaces.background, surfaces.background]}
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
          backgroundColor: authWash.orbGold,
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
          backgroundColor: authWash.orbBlue,
        }}
      />
    </View>
  );
}

type ChoiceOption<T extends string> = { value: T; label: string };

export function AuthChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useAuthColors();
  return (
    <View style={{ gap: spacing.compact, marginBottom: spacing.cardPaddingCompact }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[textStyles.label, { color: colors.foreground }]}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.small }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected, checked: selected }}
              onPress={() => {
                if (!selected) {
                  selectionHaptic();
                  onChange(option.value);
                }
              }}
              style={{ flexGrow: 1, flexBasis: '30%' }}
            >
              <View
                style={{
                  minHeight: FIELD_HEIGHT,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.compact,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.small,
                  paddingVertical: spacing.compact,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? iconWell.light : colors.card,
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    borderWidth: 2,
                    borderColor: selected ? colors.primary : colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {selected ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
                </View>
                <Text style={[textStyles.label, { flexShrink: 1, color: selected ? colors.primary : colors.muted }]}>
                  {option.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AuthDemoHint({ children }: { children: ReactNode }) {
  const { colors } = useAuthColors();
  return (
    <Text style={{ textAlign: 'center', ...textStyles.caption, color: colors.muted, marginTop: spacing.standard }}>
      {children}
    </Text>
  );
}

export function AuthDemoButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useAuthColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <View
        style={{
          minHeight: touchTarget,
          paddingHorizontal: spacing.medium,
          borderRadius: radius.button,
          borderWidth: 1.5,
          borderColor: colors.primary,
          backgroundColor: colors.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ ...textStyles.label, fontWeight: '700', color: colors.primary }}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  socialIconSlot: {
    position: 'absolute',
    left: spacing.standard,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: AUTH_CARD_MAX_WIDTH,
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.medium,
  },
  heading: {
    gap: spacing.compact,
    marginBottom: spacing.medium,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
});
