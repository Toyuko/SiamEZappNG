import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { ExploreCategoriesRow } from './ExploreCategoriesRow';
import { FeaturedServiceSpotlight } from './FeaturedServiceSpotlight';
import { HomeBookAction } from './HomeBookAction';
import { HomeHeader } from './HomeHeader';
import { QuickActionsRow } from './QuickActionsRow';
import { TrustStrip } from './TrustStrip';

export function GuestHomeContent() {
  const router = useRouter();

  useEffect(() => {
    trackFunnel('home_viewed', { audience: 'guest' });
  }, []);

  return (
    <>
      <HomeHeader title={t('home.title')} subtitle={t('home.subtitle')} />

      <View style={{ paddingHorizontal: spacing.screenPaddingX, gap: spacing.standard, paddingTop: spacing.small }}>
        <HomeBookAction
          onPress={() => {
            trackFunnel('booking_started', { source: 'home_primary' });
            router.push('/(tabs)/book');
          }}
        />
        <FeaturedServiceSpotlight />
        <QuickActionsRow />
        <ExploreCategoriesRow />
        <TrustStrip />
      </View>
    </>
  );
}
