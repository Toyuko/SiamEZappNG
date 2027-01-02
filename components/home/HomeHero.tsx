import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, ChevronRight } from 'lucide-react-native';
import { Image, StyleSheet, Text, View } from 'react-native';

import {
  accentForeground,
  elevation,
  heroGradient,
  iconSize,
  onHero,
  radius,
  spacing,
  textStyles,
} from '../../lib/theme/tokens';
import { Button } from '../ui/Button';
import { FadeInView } from '../ui/FadeInView';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');
const LOGO_SIZE = 44;
/** Taller than `Button size="lg"` so the one conversion CTA stands out. */
const CTA_HEIGHT = 54;

type HomeHeroProps = {
  badge?: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
};

/**
 * The home screen's single hero: brand gradient, the one gold Book CTA, an outline secondary.
 */
export function HomeHero({
  badge,
  title,
  subtitle,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
}: HomeHeroProps) {
  const titleParts = title.split(' EZ');
  const hasEzSplit = titleParts.length > 1 && title.toUpperCase().includes('EZ');

  return (
    <FadeInView delay={0} distance={16}>
      <LinearGradient
        colors={[...heroGradient.colors]}
        start={heroGradient.start}
        end={heroGradient.end}
        style={[styles.card, elevation.floating]}
      >
        {/* Decorative orbs */}
        <View pointerEvents="none" style={[styles.orbTop, { backgroundColor: onHero.orbLight }]} />
        <View pointerEvents="none" style={[styles.orbBottom, { backgroundColor: onHero.orbDeep }]} />

        <View style={styles.titleRow}>
          <Image source={LOGO} style={styles.logo} accessible={false} />
          <View style={styles.titleText}>
            {badge ? <Text style={[textStyles.overline, { color: onHero.highlight }]}>{badge}</Text> : null}
            <Text accessibilityRole="header" style={[textStyles.display, { color: onHero.text }]}>
              {hasEzSplit ? (
                <>
                  {titleParts[0]} <Text style={{ color: onHero.highlight }}>EZ</Text>
                  {titleParts.slice(1).join(' EZ')}
                </>
              ) : (
                title
              )}
            </Text>
          </View>
        </View>

        <Text style={[textStyles.body, styles.subtitle, { color: onHero.textMuted }]}>{subtitle}</Text>

        <View style={styles.actions}>
          <Button label={primaryLabel} variant="accent" gradient minHeight={CTA_HEIGHT} onPress={onPrimaryPress}>
            <View style={styles.ctaContent}>
              <Calendar size={iconSize.sm} color={accentForeground} strokeWidth={2.4} />
              <Text style={[textStyles.bodyStrong, styles.ctaLabel, { color: accentForeground }]}>{primaryLabel}</Text>
              <ChevronRight size={iconSize.sm} color={accentForeground} strokeWidth={2.4} />
            </View>
          </Button>
          {secondaryLabel && onSecondaryPress ? (
            <Button
              label={secondaryLabel}
              variant="secondary"
              onPress={onSecondaryPress}
              backgroundColor={onHero.ghostFill}
              borderColor={onHero.ghostBorder}
              textColor={onHero.text}
            />
          ) : null}
        </View>
      </LinearGradient>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.hero,
    paddingHorizontal: spacing.cardPadding,
    paddingTop: spacing.cardPadding,
    paddingBottom: spacing.medium,
    overflow: 'hidden',
  },
  orbTop: {
    position: 'absolute',
    right: -48,
    top: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  orbBottom: {
    position: 'absolute',
    left: -36,
    bottom: -56,
    width: 160,
    height: 100,
    borderTopLeftRadius: 80,
    borderTopRightRadius: 80,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
  },
  titleText: {
    flex: 1,
    minWidth: 0,
  },
  subtitle: {
    marginTop: spacing.small,
  },
  actions: {
    marginTop: spacing.standard,
    gap: spacing.small - 2,
  },
  ctaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.compact,
  },
  ctaLabel: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
