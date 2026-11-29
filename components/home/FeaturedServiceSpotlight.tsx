import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { getServiceStartingPriceLine } from '../../features/bookings/booking-fields';
import { getServiceDescription, getServiceTitle } from '../../features/services/service-display';
import { nextFeaturedVisit } from '../../features/services/featured-visit';
import { getActiveServices, getFeaturedServices } from '../../features/services/services.data';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { ServicePosterHero } from '../services/ServicePosterHero';
import { Button } from '../ui/Button';

function featuredPool(): ServiceItem[] {
  const featured = getFeaturedServices();
  return featured.length > 0 ? featured : getActiveServices().slice(0, 8);
}

/**
 * One featured service per visit. The choice is fixed while this screen stays focused,
 * and the shared visit memory avoids repeating the previous feature when alternatives exist.
 */
export function FeaturedServiceSpotlight() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const [service, setService] = useState<ServiceItem | null>(() => nextFeaturedVisit(featuredPool())[0] ?? null);
  const hasFocused = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocused.current) {
        hasFocused.current = true;
        return;
      }
      setService(nextFeaturedVisit(featuredPool())[0] ?? null);
    }, []),
  );

  if (!service) {
    return null;
  }

  const title = getServiceTitle(service, language);
  const description = getServiceDescription(service, language);
  const hasPrice = Boolean(service.priceFrom || service.cardPriceBaht);
  const priceLine = hasPrice ? getServiceStartingPriceLine(service, t) : '';

  const openDetails = () => {
    trackFunnel('service_viewed', { slug: service.slug, source: 'home_featured' });
    router.push(`/services/${service.slug}`);
  };

  const openBook = () => {
    trackFunnel('booking_started', { slug: service.slug, source: 'home_featured' });
    router.push({ pathname: '/(tabs)/book', params: { serviceSlug: service.slug } });
  };

  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card }}>
      <ServicePosterHero service={service} height={188} accessibilityLabel={title} />
      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 8 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: siam.blue.DEFAULT }}>
          {t('home.spotlight.label').toUpperCase()}
        </Text>
        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.foreground }} numberOfLines={2}>
          {title}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }} numberOfLines={2}>
          {description}
        </Text>
        {priceLine ? (
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.foreground }}>{priceLine}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <View style={{ flex: 1 }}>
            <Button label={t('home.spotlight.explore')} variant="secondary" size="md" onPress={openDetails} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={t('home.spotlight.book')} variant="accent" size="md" onPress={openBook} />
          </View>
        </View>
      </View>
    </View>
  );
}
