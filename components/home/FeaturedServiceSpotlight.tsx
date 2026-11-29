import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { getServiceStartingPriceLine } from '../../features/bookings/booking-fields';
import { nextFeaturedVisit } from '../../features/services/featured-visit';
import { getServiceDescription, getServiceTitle } from '../../features/services/service-display';
import { getActiveServices, getFeaturedServices } from '../../features/services/services.data';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { accentForeground, radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { ServicePosterHero } from '../services/ServicePosterHero';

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
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const [service, setService] = useState<ServiceItem | null>(() => nextFeaturedVisit(featuredPool())[0] ?? null);
  const [cardWidth, setCardWidth] = useState(0);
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
  const imageHeight = cardWidth > 0 ? Math.round(cardWidth * 0.58) : 168;

  const openDetails = () => {
    trackFunnel('service_viewed', { slug: service.slug, source: 'home_featured' });
    router.push(`/services/${service.slug}`);
  };

  const openBook = () => {
    trackFunnel('booking_started', { slug: service.slug, source: 'home_featured' });
    router.push({ pathname: '/(tabs)/book', params: { serviceSlug: service.slug } });
  };

  return (
    <View
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        if (nextWidth > 0 && nextWidth !== cardWidth) {
          setCardWidth(nextWidth);
        }
      }}
      style={{
        borderRadius: radius.lg,
        overflow: 'hidden',
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ height: imageHeight, overflow: 'hidden', backgroundColor: siam.blue.tint }}>
        <ServicePosterHero
          service={service}
          height={imageHeight}
          resizeMode="contain"
          accessibilityLabel={title}
        />
      </View>

      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: siam.blue.DEFAULT }}>
          {t('home.spotlight.label').toUpperCase()}
        </Text>
        <Text
          numberOfLines={2}
          style={{ fontSize: 18, lineHeight: 23, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}
        >
          {title}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }} numberOfLines={3}>
          {description}
        </Text>
        {priceLine ? (
          <Text style={{ marginTop: 2, fontSize: 14, fontWeight: '600', color: colors.foreground }}>{priceLine}</Text>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <View style={{ flex: 1 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.spotlight.explore')}
              onPress={openDetails}
              style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
            >
              <View
                style={{
                  height: 42,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : siam.blue.DEFAULT,
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: isDark ? colors.foreground : siam.blue.DEFAULT }}>
                  {t('home.spotlight.explore')}
                </Text>
              </View>
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.spotlight.book')}
              onPress={openBook}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
            >
              <View
                style={{
                  height: 42,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: siam.yellow.DEFAULT,
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: accentForeground }}>{t('home.spotlight.book')}</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
