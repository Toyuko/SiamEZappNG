import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { Button } from '../ui/Button';
import { ExploreCategoriesRow } from './ExploreCategoriesRow';
import { FeaturedServiceSpotlight } from './FeaturedServiceSpotlight';
import { HomeHeader } from './HomeHeader';
import { QuickActionsRow } from './QuickActionsRow';
import { TrustStrip } from './TrustStrip';

/**
 * Guest home — one clear booking path, one featured service, short exploration.
 */
export function GuestHomeContent() {
  const router = useRouter();
  const { colors } = useTheme();

  useEffect(() => {
    trackFunnel('home_viewed', { audience: 'guest' });
  }, []);

  return (
    <>
      <HomeHeader />

      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 26, fontWeight: '700', letterSpacing: -0.4, color: colors.foreground }}>
          {t('home.title')}
        </Text>
        <Text style={{ fontSize: 15, lineHeight: 21, color: colors.muted }}>{t('home.subtitle')}</Text>
      </View>

      <Button
        label={t('home.bookService')}
        variant="accent"
        minHeight={52}
        onPress={() => {
          trackFunnel('booking_started', { source: 'home_primary' });
          router.push('/(tabs)/book');
        }}
      />

      <FeaturedServiceSpotlight />
      <QuickActionsRow />
      <ExploreCategoriesRow />
      <TrustStrip />
    </>
  );
}
