import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import type { ClientCase } from '../../features/cases/cases.types';
import { getServiceTitle } from '../../features/services/service-display';
import { serviceCatalog } from '../../features/services/services.data';
import { useBookingDrafts } from '../../hooks/use-booking-drafts';
import { useCases } from '../../hooks/use-cases';
import { useDocuments } from '../../hooks/use-documents';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';
import { RequestCard } from '../cases/RequestCard';
import { Button } from '../ui/Button';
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
  const documentsQuery = useDocuments();
  const { drafts } = useBookingDrafts(true);

  const displayName = user?.name?.trim() || user?.email || '';
  const greetingName = firstName(String(displayName));

  const cases = useMemo(() => {
    const list = casesQuery.data ?? [];
    return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [casesQuery.data]);

  const recentCases = cases.slice(0, 2);
  const pendingDocs = (documentsQuery.data ?? []).filter((doc) => doc.status === 'PENDING').length;

  const draftItems = useMemo(() => {
    return drafts
      .map((draft) => {
        const service = serviceCatalog.find((item) => item.slug === draft.slug);
        return {
          slug: draft.slug,
          title: service ? getServiceTitle(service, language) : draft.slug,
        };
      })
      .slice(0, 1);
  }, [drafts, language]);

  const hasActivity = recentCases.length > 0 || pendingDocs > 0 || draftItems.length > 0;

  useEffect(() => {
    trackFunnel('home_viewed', { audience: 'member' });
  }, []);

  return (
    <>
      <HomeHeader />

      <View style={{ gap: 3 }}>
        <Text style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4, color: colors.foreground }}>
          {greetingName ? t('home.hub.greeting', { name: greetingName }) : t('home.title')}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 19, color: colors.muted }} numberOfLines={2}>
          {t('home.hub.subtitle')}
        </Text>
      </View>

      <HomeBookAction
        onPress={() => {
          trackFunnel('booking_started', { source: 'member_home_primary' });
          router.push('/(tabs)/book');
        }}
      />

      <FeaturedServiceSpotlight />
      <QuickActionsRow />

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}>
            {t('home.active.title')}
          </Text>
          {recentCases.length > 0 ? (
            <Pressable hitSlop={8} onPress={() => router.push('/(tabs)/cases')}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>{t('home.hub.viewAllCases')}</Text>
            </Pressable>
          ) : null}
        </View>

        {casesQuery.isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : hasActivity ? (
          <View style={{ gap: 8 }}>
            {recentCases.map((item: ClientCase) => (
              <RequestCard key={item.id} item={item} compact />
            ))}
            {pendingDocs > 0 ? (
              <Pressable
                onPress={() => router.push('/(tabs)/documents')}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.9 : 1,
                  borderRadius: radius.md,
                  backgroundColor: siam.blue.tint,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.foreground }}>
                  {t('home.hub.pendingDocuments', { count: pendingDocs })}
                </Text>
                <Text style={{ marginTop: 2, fontSize: 13, color: colors.muted }}>{t('home.hub.pendingDocumentsHint')}</Text>
              </Pressable>
            ) : null}
            {draftItems.map((draft) => (
              <Pressable
                key={draft.slug}
                onPress={() => router.push({ pathname: '/(tabs)/book', params: { serviceSlug: draft.slug } })}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.9 : 1,
                  borderRadius: radius.md,
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.foreground }}>{t('home.hub.resumeBooking')}</Text>
                <Text style={{ marginTop: 2, fontSize: 13, color: colors.muted }}>{draft.title}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingVertical: 4,
            }}
          >
            <Text style={{ flex: 1, fontSize: 14, color: colors.muted }}>{t('home.active.empty')}</Text>
            <Button
              label={t('home.bookService')}
              variant="secondary"
              size="md"
              fullWidth={false}
              onPress={() => {
                trackFunnel('booking_started', { source: 'member_empty_cases' });
                router.push('/(tabs)/book');
              }}
            />
          </View>
        )}
      </View>

      <ExploreCategoriesRow />
      <TrustStrip />
    </>
  );
}
