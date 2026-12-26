import { Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { accentForeground, iconWell, radius, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type BookingStepperProps = {
  /** 1-based active step */
  step: 1 | 2 | 3 | 4;
};

const STEPS = [
  { id: 1, labelKey: 'book.steps.service' },
  { id: 2, labelKey: 'book.steps.quote' },
  { id: 3, labelKey: 'book.steps.details' },
  { id: 4, labelKey: 'book.steps.confirm' },
] as const;

const DOT_SIZE = 22;

/**
 * Capsule progress indicator — yellow active step, matching the phone booking header.
 */
export function BookingStepper({ step }: BookingStepperProps) {
  const { colors, isDark } = useTheme();
  const current = STEPS[step - 1];
  const idle = isDark ? colors.border : iconWell.light;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={t('book.stepOf', { step, label: t(current.labelKey) })}
      accessibilityValue={{ min: 1, max: STEPS.length, now: step }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.compact,
        backgroundColor: colors.card,
        borderRadius: radius.full,
        paddingHorizontal: spacing.small - 2,
        paddingVertical: spacing.small - 2,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {STEPS.map((item, index) => {
        const active = item.id === step;
        const done = item.id < step;
        const reached = active || done;
        const showLine = index < STEPS.length - 1;

        return (
          <View
            key={item.id}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.micro, flexShrink: 1 }}>
              <View
                style={{
                  width: DOT_SIZE,
                  height: DOT_SIZE,
                  borderRadius: DOT_SIZE / 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: reached ? siam.yellow.DEFAULT : idle,
                }}
              >
                <Text
                  maxFontSizeMultiplier={1.4}
                  style={{
                    ...textStyles.caption,
                    fontWeight: '700',
                    color: reached ? accentForeground : colors.muted,
                  }}
                >
                  {item.id}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.4}
                style={{
                  ...textStyles.caption,
                  fontWeight: active ? '700' : '600',
                  color: active ? accentForeground : reached ? colors.foreground : colors.muted,
                  flexShrink: 1,
                }}
              >
                {t(item.labelKey)}
              </Text>
            </View>
            {showLine ? (
              <View
                style={{
                  flex: 1,
                  height: 3,
                  marginHorizontal: spacing.micro,
                  borderRadius: radius.full,
                  backgroundColor: done || active ? siam.yellow.DEFAULT : idle,
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
