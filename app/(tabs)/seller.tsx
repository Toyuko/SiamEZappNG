import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { MetricCard } from '../../components/ui/metric-card';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import {
  fetchSellerAnalytics,
  fetchSellerEnquiries,
} from '../../features/seller/seller.api';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

export default function SellerScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const analyticsQuery = useQuery({
    queryKey: ['seller-analytics'],
    queryFn: () => fetchSellerAnalytics(12),
  });
  const enquiriesQuery = useQuery({
    queryKey: ['seller-enquiries'],
    queryFn: fetchSellerEnquiries,
  });

  if (analyticsQuery.isLoading || enquiriesQuery.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }

  if (analyticsQuery.isError) {
    return (
      <ErrorState
        label={
          analyticsQuery.error instanceof Error
            ? analyticsQuery.error.message
            : t('common.tryAgain')
        }
        onRetry={() => void analyticsQuery.refetch()}
      />
    );
  }

  const stats = analyticsQuery.data;
  const enquiries = enquiriesQuery.data ?? [];

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 40,
        }}
      >
        <PageHeader title={t('seller.title')} subtitle={t('seller.subtitle')} />

        <View className="flex-row flex-wrap gap-3">
          <View className="min-w-[46%] flex-1">
            <MetricCard title={t('seller.listings')} value={stats?.listingCount ?? 0} />
          </View>
          <View className="min-w-[46%] flex-1">
            <MetricCard title="Views" value={stats?.totalViews ?? 0} />
          </View>
          <View className="min-w-[46%] flex-1">
            <MetricCard title={t('seller.enquiries')} value={stats?.totalEnquiries ?? 0} />
          </View>
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              label={t('seller.manageVehicles')}
              variant="secondary"
              onPress={() => router.push('/(tabs)/sales')}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('seller.manageProperties')}
              variant="secondary"
              onPress={() => router.push('/(tabs)/real-estate')}
            />
          </View>
        </View>

        <Section title={t('seller.listings')}>
          {(stats?.rows ?? []).length === 0 ? (
            <Card>
              <EmptyState label={t('seller.emptyListings')} />
            </Card>
          ) : (
            (stats?.rows ?? []).map((row) => (
              <Pressable
                key={`${row.listingType}-${row.listingId}`}
                onPress={() =>
                  router.push(
                    row.listingType === 'vehicle'
                      ? `/sales/${row.listingId}`
                      : `/real-estate/${row.listingId}`,
                  )
                }
              >
                <Card>
                  <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
                    {row.title}
                  </Text>
                  <Text className="mt-1 text-xs" style={{ color: colors.muted }}>
                    {row.viewCount} views · {row.enquiryCount} enquiries · {row.listingType}
                  </Text>
                </Card>
              </Pressable>
            ))
          )}
        </Section>

        <Section title={t('seller.enquiries')}>
          {enquiries.length === 0 ? (
            <Card>
              <EmptyState label={t('seller.emptyEnquiries')} />
            </Card>
          ) : (
            enquiries.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push(
                    item.listingType === 'vehicle'
                      ? `/sales/${item.listingId}`
                      : `/real-estate/${item.listingId}`,
                  )
                }
              >
                <Card>
                  <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
                    {item.listingTitle ?? item.listingId}
                  </Text>
                  <Text className="mt-1 text-xs" style={{ color: colors.muted }}>
                    {item.name} · {item.email}
                  </Text>
                  <Text className="mt-2 text-sm leading-5" style={{ color: colors.foreground }}>
                    {item.message}
                  </Text>
                </Card>
              </Pressable>
            ))
          )}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
