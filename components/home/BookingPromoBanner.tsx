import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { elevation, radius, spacing, textStyles } from '../../lib/theme/tokens';
import { Button } from '../ui/Button';
import { FadeInView } from '../ui/FadeInView';

type BookingPromoBannerProps = {
  variant?: 'promo' | 'track';
};

/**
 * Secondary promo / track card further down a screen. Deliberately a plain card with a
 * blue button: the screen's hero owns the gradient and the one gold CTA.
 */
export function BookingPromoBanner({ variant = 'promo' }: BookingPromoBannerProps) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isTrack = variant === 'track';

  return (
    <FadeInView delay={120} distance={14}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
          isDark ? null : elevation.raised,
        ]}
      >
        <View pointerEvents="none" style={[styles.accentBar, { backgroundColor: colors.primary }]} />
        <Text accessibilityRole="header" style={[textStyles.heading, { color: colors.foreground }]}>
          {isTrack ? t('home.trackBanner.title') : t('home.promoBanner.title')}
        </Text>
        <Text style={[textStyles.body, styles.subtitle, { color: colors.muted }]}>
          {isTrack ? t('home.trackBanner.subtitle') : t('home.promoBanner.subtitle')}
        </Text>
        <View style={styles.action}>
          <Button
            label={isTrack ? t('home.trackBanner.cta') : t('home.promoBanner.cta')}
            variant="primary"
            size="md"
            onPress={() => {
              if (isTrack) {
                trackFunnel('support_contacted', { source: 'home_track_banner' });
                router.push('/(tabs)/cases');
                return;
              }
              trackFunnel('booking_started', { source: 'home_promo_banner' });
              router.push('/(tabs)/book');
            }}
          />
        </View>
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.cardPadding,
    paddingLeft: spacing.cardPadding + spacing.micro,
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: spacing.micro,
  },
  subtitle: {
    marginTop: spacing.micro,
  },
  action: {
    marginTop: spacing.standard,
  },
});
