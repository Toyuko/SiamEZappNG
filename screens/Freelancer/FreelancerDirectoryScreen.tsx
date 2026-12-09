import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Search, Star } from 'lucide-react-native';

import { FreelancerSkillChips } from '../../components/freelancer/FreelancerSkillChips';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { Input } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/loading-state';
import { PageHeader } from '../../components/ui/PageHeader';
import type { FreelancerPublicCard } from '../../features/freelancer/freelancer-profile.types';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { useFreelancerDirectory } from '../../hooks/use-freelancer-directory';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { t } from '../../lib/i18n/i18n';
import { formatJobAmount } from '../../lib/jobs/format-amount';
import { spacing, surfaces } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

function FreelancerCard({ item, onPress }: { item: FreelancerPublicCard; onPress: () => void }) {
  const { colors } = useTheme();
  const name = item.user.name?.trim() || t('freelancer.publicProfile.unnamed');
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <Card>
        <View className="flex-row items-start gap-3">
          {item.user.image ? (
            <Image
              source={{ uri: item.user.image }}
              style={{ width: 56, height: 56, borderRadius: 28 }}
            />
          ) : (
            <View
              className="h-14 w-14 items-center justify-center rounded-full"
              style={{ backgroundColor: 'rgba(44, 84, 198, 0.12)' }}
            >
              <Text className="text-base font-bold" style={{ color: colors.link }}>
                {initials || '?'}
              </Text>
            </View>
          )}

          <View className="min-w-0 flex-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-base font-bold" style={{ color: colors.foreground }} numberOfLines={1}>
                {name}
              </Text>
              {item.verificationStatus === 'verified' ? (
                <Badge label={t('freelancer.verified')} variant="success" />
              ) : null}
            </View>

            {item.title ? (
              <View
                className="mt-2 self-start rounded-lg px-2.5 py-1"
                style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }}
              >
                <Text className="text-xs font-semibold" style={{ color: colors.muted }} numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
            ) : null}

            {item.totalReviews > 0 ? (
              <View className="mt-2 flex-row items-center gap-1">
                <Star size={14} color={colors.link} fill={colors.primary} />
                <Text className="text-xs font-semibold" style={{ color: colors.foreground }}>
                  {item.averageRating.toFixed(1)}
                </Text>
                <Text className="text-xs" style={{ color: colors.muted }}>
                  ({item.totalReviews})
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {item.bio ? (
          <Text className="mt-3 text-sm leading-5" style={{ color: colors.muted }} numberOfLines={3}>
            {item.bio}
          </Text>
        ) : null}

        <View className="mt-3">
          <FreelancerSkillChips skills={item.skills} maxVisible={4} />
        </View>

        {item.hourlyRate != null ? (
          <Text className="mt-3 text-sm font-bold" style={{ color: colors.link }}>
            {t('freelancer.publicProfile.fromRate', { amount: formatJobAmount(item.hourlyRate) })}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}

export function FreelancerDirectoryScreen({ showBack = true }: { showBack?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const softLaunch = useSoftLaunch();
  const [query, setQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const debouncedSkill = useDebouncedValue(skillFilter, 300);

  const directoryQuery = useFreelancerDirectory({
    q: debouncedQuery,
    skill: debouncedSkill,
  });

  const items = useMemo(
    () => directoryQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [directoryQuery.data?.pages],
  );
  const total = directoryQuery.data?.pages[0]?.total ?? 0;
  const skillSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const skill of item.skills) set.add(skill);
    }
    return Array.from(set).slice(0, 12);
  }, [items]);

  if (directoryQuery.isLoading) {
    return <LoadingState label={t('freelancer.publicProfile.directory.loading')} />;
  }

  if (directoryQuery.isError && items.length === 0) {
    const error = directoryQuery.error as unknown;
    return (
      <ErrorState
        label={error instanceof Error ? error.message : t('freelancer.publicProfile.directory.loadError')}
        onRetry={() => void directoryQuery.refetch()}
      />
    );
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={showBack ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={{ backgroundColor: colors.background }}
    >
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: 16,
          gap: spacing.stackMd,
          paddingBottom: showBack ? 40 : 40 + VOICE_FAB_SCROLL_EXTRA,
          flexGrow: 1,
        }}
        ListHeaderComponent={
          <View style={{ gap: spacing.stackMd, marginBottom: spacing.stackSm }}>
            <PageHeader
              title={t('freelancer.publicProfile.directory.title')}
              subtitle={t('freelancer.publicProfile.directory.subtitle')}
              onBack={showBack ? () => router.back() : undefined}
              primaryCta={
                softLaunch.showSmartMatch
                  ? { label: 'Try AI Matching', onPress: () => router.push('/smart-match') }
                  : undefined
              }
            />
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={t('freelancer.publicProfile.directory.searchPlaceholder')}
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon={<Search size={18} color={colors.muted} />}
            />
            {skillSuggestions.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setSkillFilter('')}
                  className="rounded-full px-3 py-1"
                  style={{
                    backgroundColor: skillFilter ? colors.card : colors.primary,
                    borderWidth: 1,
                    borderColor: skillFilter ? colors.border : colors.primary,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: skillFilter ? colors.foreground : surfaces.white }}
                  >
                    {t('freelancer.publicProfile.directory.allSkills')}
                  </Text>
                </Pressable>
                {skillSuggestions.map((skill) => {
                  const selected = skillFilter === skill;
                  return (
                    <Pressable
                      key={skill}
                      onPress={() => setSkillFilter(skill)}
                      className="rounded-full px-3 py-1"
                      style={{
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                      }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: selected ? surfaces.white : colors.foreground }}
                      >
                        {skill}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <Text className="text-sm" style={{ color: colors.muted }}>
              {total === 0
                ? t('freelancer.publicProfile.directory.resultsCountZero')
                : t('freelancer.publicProfile.directory.resultsCount', { count: total })}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <FreelancerCard item={item} onPress={() => router.push(`/freelancers/${item.slug}`)} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={directoryQuery.isRefetching && !directoryQuery.isFetchingNextPage}
            onRefresh={() => void directoryQuery.refetch()}
            tintColor={colors.link}
          />
        }
        onEndReached={() => {
          if (directoryQuery.hasNextPage && !directoryQuery.isFetchingNextPage) {
            void directoryQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          directoryQuery.isFetchingNextPage ? (
            <View className="items-center py-4">
              <ActivityIndicator color={colors.link} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            label={t('freelancer.publicProfile.directory.empty')}
            description={t('freelancer.publicProfile.directory.emptyDescription')}
          />
        }
      />
    </SafeAreaView>
  );
}
