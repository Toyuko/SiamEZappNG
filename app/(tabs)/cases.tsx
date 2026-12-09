import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Briefcase } from 'lucide-react-native';

import { CaseCard } from '../../components/cases/CaseCard';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { SkeletonList } from '../../components/ui/Skeleton';
import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { isClosedCase, sortCasesByRecent } from '../../features/cases/case-progress';
import type { ClientCase } from '../../features/cases/cases.types';
import { useCases } from '../../hooks/use-cases';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, spacing, surfaces, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type TabId = 'active' | 'completed';

export default function CasesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const { data, isLoading, isError, refetch, error, isRefetching } = useCases();
  const [tab, setTab] = useState<TabId>('active');

  const { active, completed } = useMemo(() => {
    const sorted = sortCasesByRecent(data ?? []);
    return {
      active: sorted.filter((item) => !isClosedCase(item.status)),
      completed: sorted.filter((item) => isClosedCase(item.status)),
    };
  }, [data]);

  const visible = tab === 'active' ? active : completed;

  const renderItem = useCallback(
    ({ item }: { item: ClientCase }) => <CaseCard item={item} language={language} />,
    [language],
  );

  const onRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const listHeader = (
    <View style={{ gap: spacing.sectionGap, marginBottom: spacing.stackMd }}>
      <PageHeader title={t('cases.title')} subtitle={t('cases.subtitle')} />
      <View
        accessibilityRole="tablist"
        className="flex-row"
        style={{
          padding: 4,
          gap: 4,
          borderRadius: radius.full,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        {(
          [
            { id: 'active' as const, label: t('cases.tabActive', { count: active.length }) },
            { id: 'completed' as const, label: t('cases.tabCompletedCount', { count: completed.length }) },
          ] as const
        ).map((item) => {
          const selected = tab === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(item.id)}
              style={{
                flex: 1,
                minHeight: touchTarget,
                justifyContent: 'center',
                borderRadius: radius.full,
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : 'transparent',
              }}
            >
              <Text style={{ ...textStyles.label, color: selected ? surfaces.white : colors.muted }}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  if (isError && !data) {
    return (
      <ErrorState
        label={error instanceof Error ? error.message : t('cases.loadError')}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right']} style={{ backgroundColor: colors.background }}>
      <FlatList
        data={isLoading ? [] : visible}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={listHeader}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          isLoading ? (
            <SkeletonList count={3} lines={3} />
          ) : tab === 'active' ? (
            <EmptyState
              icon={Briefcase}
              label={t('cases.emptyActiveTitle')}
              description={t('cases.emptyActiveBody')}
              actionLabel={t('home.bookService')}
              onAction={() => {
                trackFunnel('booking_started', { source: 'cases_empty' });
                router.push('/(tabs)/book');
              }}
            />
          ) : (
            <EmptyState icon={Briefcase} label={t('cases.emptyCompletedTitle')} description={t('cases.emptyCompletedBody')} />
          )
        }
        contentContainerStyle={{
          paddingHorizontal: spacing.screenPaddingX,
          paddingTop: spacing.standard,
          paddingBottom: 32 + VOICE_FAB_SCROLL_EXTRA,
          gap: spacing.stackMd,
        }}
        renderItem={renderItem}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
}
