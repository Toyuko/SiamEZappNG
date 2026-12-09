import { useRouter } from 'expo-router';
import { ChevronRight, FilePen } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { isClosedCase, needsClientAction, sortCasesByRecent } from '../../features/cases/case-progress';
import { getServiceTitle } from '../../features/services/service-display';
import { serviceCatalog } from '../../features/services/services.data';
import { useBookingDrafts } from '../../hooks/use-booking-drafts';
import { useCases } from '../../hooks/use-cases';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { iconSize, radius, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';
import { CaseCard } from '../cases/CaseCard';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/empty-state';
import { ErrorState } from '../ui/error-state';
import { Section } from '../ui/Section';
import { SkeletonCard } from '../ui/Skeleton';
import { HomeHeader } from './HomeHeader';
import { HomeSearchBar } from './HomeSearchBar';
import { PopularServicesGrid } from './PopularServicesGrid';
import { QuickActions } from './QuickActions';
import { TrustStrip } from './TrustStrip';

function firstName(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.includes('@')) {
    return trimmed.split('@')[0] ?? trimmed;
  }
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

function greetingKey(hour: number) {
  if (hour < 12) {
    return 'home.greet.morning';
  }
  if (hour < 18) {
    return 'home.greet.afternoon';
  }
  return 'home.greet.evening';
}

export function MemberHomeContent() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const user = useAuthStore((state) => state.user);
  const casesQuery = useCases();
  const { drafts } = useBookingDrafts(true);

  const name = firstName(String(user?.name?.trim() || user?.email || ''));

  const { activeCases, attention } = useMemo(() => {
    const sorted = sortCasesByRecent(casesQuery.data ?? []);
    const active = sorted.filter((item) => !isClosedCase(item.status));
    return {
      activeCases: active,
      attention: active.filter((item) => needsClientAction(item.status)),
    };
  }, [casesQuery.data]);

  /** Cases needing the customer come first, then most recently updated. */
  const spotlight = useMemo(() => {
    const seen = new Set<string>();
    return [...attention, ...activeCases]
      .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)))
      .slice(0, 2);
  }, [activeCases, attention]);

  const draftItems = useMemo(
    () =>
      drafts.slice(0, 2).map((draft) => {
        const service = serviceCatalog.find((item) => item.slug === draft.slug);
        return { slug: draft.slug, title: service ? getServiceTitle(service, language) : draft.slug };
      }),
    [drafts, language],
  );

  useEffect(() => {
    trackFunnel('home_viewed', { audience: 'member' });
  }, []);

  return (
    <>
      <HomeHeader attentionCount={attention.length} />

      <View style={{ gap: spacing.stackSm }}>
        <Text accessibilityRole="header" style={{ ...textStyles.display, color: colors.foreground }}>
          {name ? t(greetingKey(new Date().getHours()), { name }) : t('home.greet.fallback')}
        </Text>
        <Text style={{ ...textStyles.body, color: colors.muted }}>
          {attention.length > 0
            ? t('home.greet.attention', { count: attention.length })
            : activeCases.length > 0
              ? t('home.greet.active', { count: activeCases.length })
              : t('home.greet.idle')}
        </Text>
      </View>

      <HomeSearchBar />

      <QuickActions attentionCount={attention.length} />

      {draftItems.length > 0 ? (
        <View style={{ gap: spacing.stackSm }}>
          {draftItems.map((draft) => (
            <Pressable
              key={draft.slug}
              accessibilityRole="button"
              accessibilityLabel={`${t('home.hub.resumeBooking')}: ${draft.title}`}
              onPress={() => router.push({ pathname: '/(tabs)/book', params: { serviceSlug: draft.slug } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.stackMd,
                padding: spacing.cardPaddingCompact,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.primary,
                backgroundColor: colors.card,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <FilePen size={iconSize.md} color={colors.primary} />
              <View className="min-w-0 flex-1">
                <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>{t('home.hub.resumeBooking')}</Text>
                <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
                  {draft.title}
                </Text>
              </View>
              <ChevronRight size={iconSize.md} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <Section
        title={attention.length > 0 ? t('home.hub.needsAttention') : t('home.hub.activeCases')}
        subtitle={attention.length > 0 ? t('home.hub.needsAttentionSubtitle') : undefined}
      >
        {casesQuery.isLoading ? (
          <SkeletonCard lines={3} />
        ) : casesQuery.isError && !casesQuery.data ? (
          <ErrorState inline onRetry={() => void casesQuery.refetch()} />
        ) : spotlight.length > 0 ? (
          <>
            {spotlight.map((item) => (
              <CaseCard key={item.id} item={item} language={language} />
            ))}
            {activeCases.length > spotlight.length || (casesQuery.data?.length ?? 0) > spotlight.length ? (
              <Button
                label={t('home.hub.viewAllCases')}
                variant="ghost"
                size="md"
                onPress={() => router.push('/(tabs)/cases')}
              />
            ) : null}
          </>
        ) : (
          <EmptyState
            label={t('home.hub.noActiveTitle')}
            description={t('home.hub.emptyCases')}
            actionLabel={t('home.bookService')}
            onAction={() => {
              trackFunnel('booking_started', { source: 'member_empty_cases' });
              router.push('/(tabs)/book');
            }}
          />
        )}
      </Section>

      <PopularServicesGrid title={t('home.whatDoYouNeed')} subtitle={t('home.chooseServiceHint')} />

      <TrustStrip />
    </>
  );
}
