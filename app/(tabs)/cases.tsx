import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { RequestCard } from '../../components/cases/RequestCard';
import { BrandHeader } from '../../components/ui/BrandHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useCases } from '../../hooks/use-cases';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type TabId = 'active' | 'completed';

const COMPLETED_STATUSES = new Set(['COMPLETED', 'CANCELLED', 'CLOSED', 'DONE']);

export default function CasesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch, error } = useCases();
  const [tab, setTab] = useState<TabId>('active');

  const cases = data ?? [];
  const filtered = useMemo(() => {
    if (tab === 'completed') {
      return cases.filter((item) => COMPLETED_STATUSES.has(String(item.status).toUpperCase()));
    }
    return cases.filter((item) => !COMPLETED_STATUSES.has(String(item.status).toUpperCase()));
  }, [cases, tab]);

  const activeCount = cases.filter((item) => !COMPLETED_STATUSES.has(String(item.status).toUpperCase())).length;

  if (isLoading) {
    return <LoadingState label={t('cases.loading')} />;
  }

  if (isError) {
    return <ErrorState label={error instanceof Error ? error.message : t('cases.loadError')} onRetry={() => void refetch()} />;
  }

  const listHeader = (
    <View style={{ gap: spacing.stackLg, marginBottom: spacing.stackMd }}>
      <BrandHeader title={t('cases.title')} subtitle={t('cases.subtitle')} />
      <SegmentedControl
        options={[
          { value: 'active', label: t('cases.tabActive', { count: activeCount }) },
          { value: 'completed', label: t('cases.tabCompleted') },
        ]}
        value={tab}
        onChange={(value) => setTab(value as TabId)}
      />
    </View>
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={listHeader}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          <EmptyState
            label={t('cases.empty')}
            action={
              <Button
                label={t('home.bookService')}
                variant="accent"
                gradient
                onPress={() => {
                  trackFunnel('booking_started', { source: 'cases_empty' });
                  router.push('/(tabs)/book');
                }}
              />
            }
          />
        }
        contentContainerStyle={{
          paddingHorizontal: spacing.screenPaddingX,
          paddingTop: spacing.stackMd,
          paddingBottom: 32,
          gap: spacing.stackMd,
        }}
        renderItem={({ item }) => <RequestCard item={item} />}
      />
    </SafeAreaView>
  );
}
