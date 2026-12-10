import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { selectionHaptic } from '../../lib/haptics';
import { motion } from '../../lib/theme/motion';
import { useTheme } from '../../lib/theme/theme';
import {
  elevation,
  iconSize,
  iconWell,
  inputFill,
  radius,
  socialBrand,
  spacing,
  textStyles,
  touchTarget,
} from '../../lib/theme/tokens';

/** Height of auth inputs and buttons — above the 44pt minimum, matching `Button size="md"`. */
const FIELD_HEIGHT = 50;
/** Widest the auth card grows on tablets and web. */
export const AUTH_CARD_MAX_WIDTH = 440;

/** Theme colours plus the auth-specific input fill. */
export function useAuthColors() {
  const { colors, resolvedTheme, isDark } = useTheme();
  return {
    colors,
    isLight: resolvedTheme === 'light',
    pageBackground: colors.background,
    inputFill: isDark ? inputFill.dark : inputFill.light,
  };
}

/** The raised card that holds a sign-in or sign-up form. */
export function AuthCard({ children }: { children: ReactNode }) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        // In dark themes the hairline border separates the card; a shadow would just muddy it.
        isDark ? null : elevation.raised,
      ]}
    >
      {children}
    </View>
  );
}

/** Logo, title and subtitle at the top of an auth card. */
export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.heading}>
      <AuthLogo />
      <Text accessibilityRole="header" style={[textStyles.title, styles.centered, { color: colors.foreground }]}>
        {title}
      </Text>
      <Text style={[textStyles.body, styles.centered, { color: colors.muted }]}>{subtitle}</Text>
    </View>
  );
}

/**
 * The SiamEZ brand logo (blue circle + gold elephant).
 * Uses the transparent cut-out: assets/siamez-logo.png has a black square behind the circle,
 * which showed as a black ring around the logo.
 */
export function AuthLogo({ size = 84 }: { size?: number }) {
  return (
    <Image
      source={require('../../assets/brand/siamez-logo-transparent.png')}
      style={{ alignSelf: 'center', width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="SiamEZ logo"
    />
  );
}

type AuthFieldProps = TextInputProps & {
  label: string;
  rightElement?: ReactNode;
};

/** Labeled, soft-filled input. */
export function AuthField({ label, rightElement, style, ...inputProps }: AuthFieldProps) {
  const { colors, inputFill: fill } = useAuthColors();
  return (
    <View style={styles.field}>
      <Text style={[textStyles.label, { color: colors.foreground }]}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          style={[
            textStyles.body,
            styles.input,
            {
              backgroundColor: fill,
              color: colors.foreground,
              paddingRight: rightElement ? touchTarget + spacing.micro : spacing.cardPaddingCompact,
            },
            style,
          ]}
          {...inputProps}
        />
        {rightElement ? <View style={styles.inputAccessory}>{rightElement}</View> : null}
      </View>
    </View>
  );
}

/** "Or continue with email" style divider. */
export function OrDivider({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.divider}>
      <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      <Text style={[textStyles.label, { color: colors.muted }]}>{label}</Text>
      <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
    </View>
  );
}

type SocialKind = 'google' | 'google-outline' | 'facebook' | 'line' | 'guest';

/** Full-width social / guest auth button. Provider buttons keep the provider's brand colour. */
export function SocialButton({ label, onPress, kind }: { label: string; onPress: () => void; kind: SocialKind }) {
  const { colors } = useTheme();
  const palette = {
    google: { bg: socialBrand.google, border: socialBrand.google, fg: socialBrand.onBrand, borderWidth: 0 },
    'google-outline': { bg: colors.card, border: colors.border, fg: colors.foreground, borderWidth: 1.5 },
    facebook: { bg: socialBrand.facebook, border: socialBrand.facebook, fg: socialBrand.onBrand, borderWidth: 0 },
    line: { bg: socialBrand.line, border: socialBrand.line, fg: socialBrand.onBrand, borderWidth: 0 },
    guest: { bg: colors.card, border: colors.primary, fg: colors.primary, borderWidth: 1.5 },
  }[kind];

  const mark =
    kind === 'google' || kind === 'google-outline' ? (
      <Icon name="logo-google" size={iconSize.md} color={palette.fg} />
    ) : kind === 'facebook' ? (
      <Icon name="logo-facebook" size={iconSize.md} color={palette.fg} />
    ) : kind === 'line' ? (
      // No LINE mark in the icon set; the wordmark is how LINE asks to be shown without the logo.
      <Text style={[textStyles.overline, { color: palette.fg }]}>LINE</Text>
    ) : null;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.socialSlot}>
      {({ pressed }) => (
        <View
          style={[
            styles.socialButton,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              borderWidth: palette.borderWidth,
              opacity: pressed ? 0.9 : 1,
              transform: [{ scale: pressed ? motion.buttonPressScale : 1 }],
            },
          ]}
        >
          {mark ? <View style={styles.socialMark}>{mark}</View> : null}
          <Text style={[textStyles.bodyStrong, styles.centered, { color: palette.fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Gold full-width submit button (Sign in / Create account): the screen's one conversion CTA. */
export function AuthSubmitButton({ label, onPress, loading }: { label: string; onPress: () => void; loading?: boolean }) {
  return (
    <View style={styles.submit}>
      <Button variant="accent" gradient size="md" minHeight={FIELD_HEIGHT} fullWidth label={label} loading={loading} onPress={onPress} />
    </View>
  );
}

/** "Don't have an account? Create account" style footer link. */
export function AuthSwitchLink({ prompt, actionLabel, onPress }: { prompt: string; actionLabel: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.switchRow}>
      <Text style={[textStyles.body, { color: colors.muted }]}>{prompt}</Text>
      <Pressable accessibilityRole="link" accessibilityLabel={actionLabel} hitSlop={spacing.small} onPress={onPress}>
        <Text style={[textStyles.bodyStrong, { color: colors.link }]}>{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

type ChoiceOption<T extends string> = { value: T; label: string };

/** Radio-style choice cards (e.g. account type). Labels wrap rather than truncate. */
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
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[textStyles.label, { color: colors.foreground }]}>{label}</Text>
      <View style={styles.choiceRow}>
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
              style={styles.choiceSlot}
            >
              <View
                style={[
                  styles.choice,
                  {
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? (isDark ? iconWell.dark : iconWell.light) : colors.card,
                  },
                ]}
              >
                <View style={[styles.radio, { borderColor: selected ? colors.primary : colors.border }]}>
                  {selected ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
                </View>
                <Text style={[textStyles.label, styles.choiceLabel, { color: selected ? colors.link : colors.muted }]}>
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

/** Small demo-credentials hint shown at the bottom of the auth card. */
export function AuthDemoHint({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <Text style={[textStyles.caption, styles.centered, styles.demoHint, { color: colors.muted }]}>{children}</Text>;
}

/** Outlined demo-account button below the auth card. */
export function AuthDemoButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Button variant="secondary" size="sm" minHeight={touchTarget} label={label} onPress={onPress} />;
}

const RADIO_SIZE = 18;

const styles = StyleSheet.create({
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
  },
  centered: {
    textAlign: 'center',
  },
  field: {
    gap: spacing.compact,
    marginBottom: spacing.cardPaddingCompact,
  },
  inputWrap: {
    justifyContent: 'center',
  },
  input: {
    minHeight: FIELD_HEIGHT,
    borderRadius: radius.button,
    paddingHorizontal: spacing.cardPaddingCompact,
    paddingVertical: spacing.small,
  },
  inputAccessory: {
    position: 'absolute',
    right: 0,
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
    marginVertical: spacing.cardPaddingCompact,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  socialSlot: {
    width: '100%',
    marginBottom: spacing.small,
  },
  socialButton: {
    width: '100%',
    minHeight: FIELD_HEIGHT,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // Room for the provider mark on the left so a long (Thai) label never runs under it.
    paddingHorizontal: spacing.hero + spacing.compact,
    paddingVertical: spacing.compact,
  },
  socialMark: {
    position: 'absolute',
    left: spacing.standard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submit: {
    marginTop: spacing.micro,
  },
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: spacing.micro,
    marginTop: spacing.standard,
    minHeight: touchTarget,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.small,
  },
  choiceSlot: {
    flexGrow: 1,
    flexBasis: '30%',
  },
  choice: {
    minHeight: FIELD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.compact,
    borderRadius: radius.button,
    paddingHorizontal: spacing.small,
    paddingVertical: spacing.compact,
  },
  choiceLabel: {
    flexShrink: 1,
  },
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: RADIO_SIZE / 2 - 1,
    height: RADIO_SIZE / 2 - 1,
    borderRadius: RADIO_SIZE / 4,
  },
  demoHint: {
    marginTop: spacing.standard,
  },
});
