import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { RequestCard } from '../../components/cases/RequestCard';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { useCases } from '../../hooks/use-cases';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { radius, spacing } from '../../lib/theme/tokens';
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
    <View style={{ gap: 14, marginBottom: spacing.stackMd }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 28, fontWeight: '700', letterSpacing: -0.4, color: colors.foreground }}>
          {t('cases.title')}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }}>{t('cases.subtitle')}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            { id: 'active' as const, label: t('cases.tabActive', { count: activeCount }) },
            { id: 'completed' as const, label: t('cases.tabCompleted') },
          ] as const
        ).map((item) => {
          const selected = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: radius.full,
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : 'transparent',
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: selected ? '#FFFFFF' : colors.muted }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <View style={{ gap: 16 }}>
            <EmptyState label={t('cases.empty')} />
            <Button
              label={t('home.bookService')}
              variant="accent"
              gradient
              onPress={() => {
                trackFunnel('booking_started', { source: 'cases_empty' });
                router.push('/(tabs)/book');
              }}
            />
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, gap: spacing.stackMd }}
        renderItem={({ item }) => <RequestCard item={item} />}
      />
    </SafeAreaView>
  );
}
