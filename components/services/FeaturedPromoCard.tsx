import { Calendar, ChevronRight, Info } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  getServiceDescription,
  getServiceTitle,
} from '../../features/services/service-display';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { motion } from '../../lib/theme/motion';
import { accentForeground, elevation, iconSize, onHero, radius, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { Button } from '../ui/Button';
import { ServicePosterHero } from './ServicePosterHero';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type FeaturedPromoCardProps = {
  service: ServiceItem;
  width: number;
  height: number;
  isActive?: boolean;
};

/**
 * Large immersive featured campaign card — image-led with gradient + Book Now.
 */
export function FeaturedPromoCard({ service, width, height, isActive = true }: FeaturedPromoCardProps) {
  const router = useRouter();
  const language = useLanguageStore((s) => s.language);
  const title = getServiceTitle(service, language);
  const description = getServiceDescription(service, language);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const openBook = () => {
    trackFunnel('booking_started', { slug: service.slug, source: 'featured_promo' });
    router.push({ pathname: '/(tabs)/book', params: { serviceSlug: service.slug } });
  };

  const openDetails = () => {
    trackFunnel('service_viewed', { slug: service.slug, source: 'featured_promo' });
    router.push(`/services/${service.slug}`);
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityElementsHidden={!isActive}
      importantForAccessibility={isActive ? 'auto' : 'no-hide-descendants'}
      onPress={openDetails}
      onPressIn={() => {
        scale.value = withTiming(motion.pressScale, { duration: motion.cardPress });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: motion.cardPress });
      }}
      style={[
        animatedStyle,
        {
          width,
          height,
          borderRadius: radius.hero,
          overflow: 'hidden',
          backgroundColor: siam.blue.navy,
          ...elevation.floating,
        },
      ]}
    >
      <ServicePosterHero
        service={service}
        width={width}
        height={height}
        resizeMode="cover"
        showLoading
        indicatorColor={onHero.text}
        accessibilityLabel={title}
      />

      <LinearGradient
        colors={[...onHero.photoScrim]}
        locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
        pointerEvents="none"
      />

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          padding: spacing.cardPadding,
          justifyContent: 'space-between',
        }}
      >
        <View className="flex-row items-start justify-between">
          <View
            style={{
              backgroundColor: siam.yellow.DEFAULT,
              paddingHorizontal: spacing.small,
              paddingVertical: spacing.micro + 2,
              borderRadius: radius.full,
            }}
          >
            <Text style={{ ...textStyles.overline, color: accentForeground }}>
              {t('services.featuredBadge')}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: onHero.chipFill,
              paddingHorizontal: spacing.small - 2,
              paddingVertical: spacing.micro,
              borderRadius: radius.full,
            }}
          >
            <Text style={{ ...textStyles.caption, fontWeight: '600', color: onHero.textMuted }}>
              {t('services.swipeToExplore')}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.small - 2 }}>
          <Text style={{ ...textStyles.overline, color: onHero.highlight }}>
            {t('services.easyFastReliable')}
          </Text>
          <Text accessibilityRole="header" numberOfLines={3} style={{ ...textStyles.display, color: onHero.text }}>
            {title}
          </Text>
          <Text numberOfLines={2} style={{ ...textStyles.body, color: onHero.textMuted }}>
            {description}
          </Text>

          <View style={{ gap: spacing.compact, marginTop: spacing.micro }}>
            <Button
              label={t('cta.bookNow')}
              variant="accent"
              gradient
              minHeight={54}
              onPress={openBook}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.compact }}>
                <Calendar size={iconSize.sm} color={accentForeground} strokeWidth={2.4} />
                <Text style={{ ...textStyles.bodyStrong, color: accentForeground }}>{t('cta.bookNow')}</Text>
                <ChevronRight size={iconSize.sm} color={accentForeground} strokeWidth={2.4} />
              </View>
            </Button>
            <Button
              label={t('services.moreInfo')}
              variant="secondary"
              minHeight={48}
              backgroundColor={onHero.ghostFill}
              borderColor={onHero.ghostBorder}
              textColor={onHero.text}
              onPress={openDetails}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.compact }}>
                <Info size={iconSize.sm} color={onHero.text} strokeWidth={2.2} />
                <Text style={{ ...textStyles.bodyStrong, color: onHero.text }}>{t('services.moreInfo')}</Text>
              </View>
            </Button>
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
}
