import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react-native';

import { accentForeground, heroGradient, iconSize, onHero, radius, siam, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { Button } from './Button';

export type PageHeaderCta = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
};

type PageHeaderProps = {
  title: string;
  subtitle?: string | ReactNode;
  /** Optional pill label */
  badge?: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: ReactNode;
  primaryCta?: PageHeaderCta;
  secondaryCta?: PageHeaderCta;
};

/**
 * Shared branded header — static decorative orbs (no continuous loops).
 */
export function PageHeader({ title, subtitle, badge, onBack, backLabel, rightSlot, primaryCta, secondaryCta }: PageHeaderProps) {
  return (
    <LinearGradient
      colors={[...heroGradient.colors]}
      start={heroGradient.start}
      end={heroGradient.end}
      style={{
        borderRadius: radius.xl,
        padding: spacing.cardPadding,
        overflow: 'hidden',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: 'rgba(21, 89, 214, 0.35)',
          top: -48,
          right: -28,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: 'rgba(5, 42, 112, 0.45)',
          bottom: -36,
          left: -24,
        }}
      />

      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? 'Back'}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            minHeight: touchTarget,
            minWidth: touchTarget,
            marginBottom: spacing.stackSm,
            gap: 4,
          }}
        >
          <ChevronLeft size={iconSize.lg} color={onHero.text} strokeWidth={2.5} />
          {backLabel ? (
            <Text style={{ ...textStyles.label, color: onHero.text }}>
              {backLabel}
            </Text>
          ) : null}
        </Pressable>
      ) : null}

      {badge ? (
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: siam.yellow.DEFAULT,
            paddingHorizontal: spacing.stackMd + 2,
            paddingVertical: 6,
            borderRadius: radius.full,
            marginBottom: spacing.stackMd,
          }}
        >
          <Text style={{ ...textStyles.label, fontWeight: '700', color: accentForeground }}>{badge}</Text>
        </View>
      ) : null}

      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Text style={{ ...textStyles.display, color: onHero.text }}>
            {title}
          </Text>
          {typeof subtitle === 'string' ? (
            <Text style={{ ...textStyles.body, marginTop: spacing.compact, color: onHero.textMuted }}>
              {subtitle}
            </Text>
          ) : (
            subtitle
          )}
        </View>
        {rightSlot}
      </View>

      {primaryCta || secondaryCta ? (
        <View className="mt-4 gap-2.5">
          {primaryCta ? (
            <Button
              label={primaryCta.label}
              variant={primaryCta.variant === 'secondary' ? 'secondary' : 'accent'}
              gradient={primaryCta.variant !== 'secondary'}
              onPress={primaryCta.onPress}
              textColor={primaryCta.variant === 'secondary' ? onHero.text : accentForeground}
              backgroundColor={primaryCta.variant === 'secondary' ? onHero.ghostFill : undefined}
              borderColor={primaryCta.variant === 'secondary' ? onHero.ghostBorder : undefined}
            />
          ) : null}
          {secondaryCta ? (
            <Button
              label={secondaryCta.label}
              variant="secondary"
              onPress={secondaryCta.onPress}
              backgroundColor={onHero.ghostFill}
              borderColor={onHero.ghostBorder}
              textColor={onHero.text}
            />
          ) : null}
        </View>
      ) : null}
    </LinearGradient>
  );
}
