import { useRouter } from 'expo-router';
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
import { radius, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';
import { CaseCard } from '../cases/CaseCard';
import { EmptyState } from '../ui/empty-state';
import { ErrorState } from '../ui/error-state';
import { SkeletonCard } from '../ui/Skeleton';
import { ExploreCategoriesRow } from './ExploreCategoriesRow';
import { FeaturedServiceSpotlight } from './FeaturedServiceSpotlight';
import { HomeBookAction } from './HomeBookAction';
import { HomeHeader } from './HomeHeader';
import { QuickActionsRow } from './QuickActionsRow';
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
      <HomeHeader
        title={name ? t('home.hub.greeting', { name }) : t('home.title')}
        subtitle={t('home.hub.subtitle')}
      />

      <View style={{ paddingHorizontal: spacing.screenPaddingX, gap: spacing.standard, paddingTop: spacing.small }}>
        <HomeBookAction
          onPress={() => {
            trackFunnel('booking_started', { source: 'member_home_primary' });
            router.push('/(tabs)/book');
          }}
        />

        <FeaturedServiceSpotlight />
        <QuickActionsRow />

        {draftItems.length > 0 ? (
          <View style={{ gap: spacing.stackSm }}>
            {draftItems.map((draft) => (
              <Pressable
                key={draft.slug}
                accessibilityRole="button"
                accessibilityLabel={`${t('home.hub.resumeBooking')}: ${draft.title}`}
                onPress={() => router.push({ pathname: '/(tabs)/book', params: { serviceSlug: draft.slug } })}
                style={({ pressed }) => ({
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: colors.primary,
                  backgroundColor: colors.card,
                  padding: spacing.cardPaddingCompact,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>{t('home.hub.resumeBooking')}</Text>
                <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
                  {draft.title}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ ...textStyles.heading, fontWeight: '700', color: colors.foreground }}>
              {attention.length > 0 ? t('home.hub.needsAttention') : t('home.active.title')}
            </Text>
            {activeCases.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.hub.viewAllCases')}
                hitSlop={8}
                onPress={() => router.push('/(tabs)/cases')}
              >
                <Text style={{ ...textStyles.label, color: colors.link }}>{t('home.hub.viewAllCases')}</Text>
              </Pressable>
            ) : null}
          </View>

          {casesQuery.isLoading ? (
            <SkeletonCard lines={3} />
          ) : casesQuery.isError && !casesQuery.data ? (
            <ErrorState inline onRetry={() => void casesQuery.refetch()} />
          ) : spotlight.length > 0 ? (
            spotlight.map((item) => <CaseCard key={item.id} item={item} language={language} />)
          ) : (
            <EmptyState
              label={t('home.hub.noActiveTitle')}
              description={t('home.active.empty')}
              actionLabel={t('home.bookService')}
              onAction={() => {
                trackFunnel('booking_started', { source: 'member_empty_cases' });
                router.push('/(tabs)/book');
              }}
            />
          )}
        </View>

        <ExploreCategoriesRow />
        <TrustStrip />
      </View>
    </>
  );
}
