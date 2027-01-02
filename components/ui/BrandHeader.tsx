import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { heroGradient, onHero, radius, shadows, spacing, textStyles } from '../../lib/theme/tokens';

type BrandHeaderProps = {
  title: string;
  subtitle?: string;
};

/**
 * Compact branded blue header for secondary screens (More, Account).
 */
export function BrandHeader({ title, subtitle }: BrandHeaderProps) {
  return (
    <LinearGradient
      colors={[...heroGradient.colors]}
      start={heroGradient.start}
      end={heroGradient.end}
      style={{
        borderRadius: radius.xl,
        paddingHorizontal: spacing.cardPadding,
        paddingVertical: spacing.cardPadding,
        overflow: 'hidden',
        ...shadows.cardMedium,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -30,
          top: -24,
          width: 110,
          height: 110,
          borderRadius: 55,
          backgroundColor: onHero.orbLight,
        }}
      />
      <Text style={{ ...textStyles.title, color: onHero.text }}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ ...textStyles.body, marginTop: spacing.micro, color: onHero.textMuted }}>
          {subtitle}
        </Text>
      ) : null}
    </LinearGradient>
  );
}
