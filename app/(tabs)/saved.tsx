import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { CachedImage } from '../../components/ui/CachedImage';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import {
  deleteSavedSearch,
  fetchSavedSearches,
} from '../../features/marketplace/saved-searches.api';
import type { HubListingCard } from '../../features/marketplace/marketplace.types';
import { useMarketplaceEngagement } from '../../hooks/use-marketplace-engagement';
import { formatMoney } from '../../lib/format/money';
import { t } from '../../lib/i18n/i18n';
import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

function ListingRow({
  card,
  onPress,
}: {
  card: HubListingCard;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card>
        <View className="flex-row gap-3">
          <CachedImage
            source={{ uri: card.heroImageUrl }}
            style={{ height: 72, width: 72, borderRadius: radius.md }}
            recyclingKey={card.listingId}
          />
          <View className="min-w-0 flex-1">
            <Text className="text-sm font-semibold" style={{ color: colors.foreground }} numberOfLines={2}>
              {card.title}
            </Text>
            {card.subtitle ? (
              <Text className="mt-0.5 text-xs" style={{ color: colors.muted }} numberOfLines={1}>
                {card.subtitle}
              </Text>
            ) : null}
            <Text className="mt-1 text-sm font-semibold" style={{ color: colors.primary }}>
              {formatMoney(card.priceAmount, card.priceCurrency)}
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export default function SavedHubScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const engagement = useMarketplaceEngagement();
  const searchesQuery = useQuery({
    queryKey: ['saved-searches'],
    queryFn: fetchSavedSearches,
  });
  const removeSearch = useMutation({
    mutationFn: deleteSavedSearch,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['saved-searches'] }),
  });

  if (engagement.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }

  if (engagement.isError) {
    return (
      <ErrorState
        label={
          engagement.error instanceof Error ? engagement.error.message : t('common.tryAgain')
        }
        onRetry={() => void engagement.refetch()}
      />
    );
  }

  const data = engagement.data;
  const openCard = (card: HubListingCard) => {
    if (card.listingType === 'vehicle') {
      router.push(`/sales/${card.listingId}`);
    } else {
      router.push(`/real-estate/${card.listingId}`);
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 40,
        }}
      >
        <PageHeader
          title={t('saved.title')}
          subtitle={t('saved.subtitle')}
        />

        <Section title={t('saved.savedSearches')}>
          {(searchesQuery.data ?? []).length === 0 ? (
            <Card>
              <EmptyState label={t('saved.empty')} description={t('saved.emptyHint')} />
            </Card>
          ) : (
            (searchesQuery.data ?? []).map((search) => (
              <Card key={search.id}>
                <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
                  {search.name}
                </Text>
                <Text className="mt-1 text-xs uppercase tracking-wide" style={{ color: colors.muted }}>
                  {search.listingType}
                </Text>
                <Pressable
                  className="mt-2 self-start"
                  onPress={() => {
                    Alert.alert(t('sales.delete'), search.name, [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('sales.delete'),
                        style: 'destructive',
                        onPress: () => removeSearch.mutate(search.id),
                      },
                    ]);
                  }}
                >
                  <Text className="text-xs font-semibold" style={{ color: colors.danger }}>
                    {t('sales.delete')}
                  </Text>
                </Pressable>
              </Card>
            ))
          )}
        </Section>

        <Section title={t('saved.savedListings')}>
          {(data?.saved ?? []).length === 0 ? (
            <Card>
              <EmptyState label={t('saved.empty')} />
            </Card>
          ) : (
            (data?.saved ?? []).map((card) => (
              <ListingRow
                key={`saved-${card.listingType}-${card.listingId}`}
                card={card}
                onPress={() => openCard(card)}
              />
            ))
          )}
        </Section>

        <Section title={t('saved.recentlyViewed')}>
          {(data?.recent ?? []).length === 0 ? (
            <Card>
              <EmptyState label={t('saved.empty')} />
            </Card>
          ) : (
            (data?.recent ?? []).map((card) => (
              <ListingRow
                key={`recent-${card.listingType}-${card.listingId}`}
                card={card}
                onPress={() => openCard(card)}
              />
            ))
          )}
        </Section>

        <Section title={t('saved.compare')}>
          {(data?.compare ?? []).length === 0 ? (
            <Card>
              <EmptyState label={t('saved.empty')} />
            </Card>
          ) : (
            (data?.compare ?? []).map((card) => (
              <ListingRow
                key={`compare-${card.listingType}-${card.listingId}`}
                card={card}
                onPress={() => openCard(card)}
              />
            ))
          )}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
