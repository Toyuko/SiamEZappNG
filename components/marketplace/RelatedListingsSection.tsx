import { useQuery } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Card } from '../ui/Card';
import { Section } from '../ui/Section';
import { fetchRelatedListings } from '../../features/marketplace/related.api';
import type { MarketplaceListingType } from '../../features/marketplace/marketplace.types';
import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';

export function RelatedListingsSection({
  listingType,
  listingId,
}: {
  listingType: MarketplaceListingType;
  listingId: string;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const query = useQuery({
    queryKey: ['related-listings', listingType, listingId],
    queryFn: () => fetchRelatedListings(listingType, listingId),
    enabled: Boolean(listingId),
  });

  const related = query.data?.related ?? [];
  const alsoViewed = query.data?.alsoViewed ?? [];
  if (!query.isSuccess || (related.length === 0 && alsoViewed.length === 0)) {
    return null;
  }

  const open = (type: MarketplaceListingType, id: string) => {
    if (type === 'vehicle') router.push(`/sales/${id}`);
    else router.push(`/real-estate/${id}`);
  };

  const renderRows = (
    items: { id: string; title: string; listingType: MarketplaceListingType }[],
    keyPrefix: string,
  ) => (
    <Card>
      <View className="gap-1">
        {items.map((item, index) => (
          <View key={`${keyPrefix}-${item.id}`}>
            <Pressable
              onPress={() => open(item.listingType, item.id)}
              accessibilityRole="button"
              style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, paddingVertical: 10 })}
            >
              <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
                {item.title}
              </Text>
              <Text className="mt-0.5 text-xs uppercase tracking-wide" style={{ color: colors.muted }}>
                {item.listingType}
              </Text>
            </Pressable>
            {index < items.length - 1 ? (
              <View style={{ height: 1, backgroundColor: colors.border }} />
            ) : null}
          </View>
        ))}
      </View>
    </Card>
  );

  return (
    <View className="gap-4">
      {related.length > 0 ? (
        <Section title={t('marketplace.relatedListings')} subtitle={t('marketplace.relatedSubtitle')}>
          {renderRows(related, 'related')}
        </Section>
      ) : null}
      {alsoViewed.length > 0 ? (
        <Section title={t('marketplace.alsoViewed')} subtitle={t('marketplace.alsoViewedSubtitle')}>
          {renderRows(alsoViewed, 'also')}
        </Section>
      ) : null}
    </View>
  );
}
