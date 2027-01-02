import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { getServiceStartingPriceLine } from '../../features/bookings/booking-fields';
import { CATEGORY_IMAGES } from '../../features/services/category-images';
import { nextFeaturedVisit } from '../../features/services/featured-visit';
import { getServiceDescription, getServiceTitle } from '../../features/services/service-display';
import { getActiveServices, getFeaturedServices } from '../../features/services/services.data';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { accentForeground, onHero, radius, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

function featuredPool(): ServiceItem[] {
  const featured = getFeaturedServices();
  return featured.length > 0 ? featured : getActiveServices().slice(0, 8);
}

export function FeaturedServiceSpotlight() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const { width } = useWindowDimensions();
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
  const mediaWidth = Math.max(280, width - spacing.screenPaddingX * 2);
  const mediaHeight = Math.round(mediaWidth * 0.52);
  const photo = CATEGORY_IMAGES[service.category];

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
      style={{
        borderRadius: radius.lg,
        overflow: 'hidden',
        backgroundColor: colors.card,
      }}
    >
      <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={openDetails}>
        <View style={{ width: '100%', height: mediaHeight, overflow: 'hidden' }}>
          <Image source={photo} style={{ width: '100%', height: mediaHeight }} resizeMode="cover" />
          <LinearGradient
            colors={['transparent', onHero.orbDeep]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 64 }}
            pointerEvents="none"
          />
          <View
            style={{
              position: 'absolute',
              left: 12,
              top: 12,
              backgroundColor: siam.yellow.DEFAULT,
              borderRadius: radius.full,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <Text style={{ ...textStyles.overline, color: accentForeground }}>{t('home.spotlight.label')}</Text>
          </View>
        </View>
      </Pressable>

      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 6 }}>
        <Text numberOfLines={1} style={{ ...textStyles.heading, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}>
          {title}
        </Text>
        <Text style={{ ...textStyles.caption, lineHeight: 18, color: colors.muted }} numberOfLines={2}>
          {description}
        </Text>
        {priceLine ? (
          <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', color: colors.foreground }}>{priceLine}</Text>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <View style={{ flex: 1 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.spotlight.explore')}
              onPress={openDetails}
              style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
            >
              <View
                style={{
                  minHeight: 44,
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : siam.blue.DEFAULT,
                }}
              >
                <Text style={{ ...textStyles.label, color: isDark ? colors.foreground : siam.blue.DEFAULT }}>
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
              style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
            >
              <View
                style={{
                  minHeight: 44,
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: siam.yellow.DEFAULT,
                }}
              >
                <Text style={{ ...textStyles.label, fontWeight: '700', color: accentForeground }}>
                  {t('home.spotlight.book')}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
