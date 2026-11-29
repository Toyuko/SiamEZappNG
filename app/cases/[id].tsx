import { Text, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { caseNextStep } from '../../components/cases/RequestCard';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { StatusBadge } from '../../components/ui/status-badge';
import { SupportChatButton, mapToSupportServiceKey } from '../../features/support';
import { useCase } from '../../hooks/use-case';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, siam, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

const TIMELINE = ['NEW', 'IN_PROGRESS', 'COMPLETED'] as const;

export default function CaseDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const language = useLanguageStore((state) => state.language);
  const { isGuest, accessToken } = useAuthStore();
  const { data, isLoading, isError, refetch, error } = useCase(id);

  useEffect(() => {
    if (isGuest || !accessToken) {
      router.replace('/(auth)/login');
    }
  }, [accessToken, isGuest, router]);

  if (isLoading) {
    return <LoadingState label={t('caseDetail.loading')} />;
  }

  if (isError) {
    return <ErrorState label={error instanceof Error ? error.message : t('caseDetail.loadError')} onRetry={() => void refetch()} />;
  }

  const status = String(data?.status ?? 'UNKNOWN');
  const activeIndex =
    status === 'COMPLETED' ? 2 : status === 'IN_PROGRESS' || status === 'WAITING_CLIENT' ? 1 : status === 'NEW' ? 0 : -1;
  const next = caseNextStep(status);

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: spacing.section, paddingBottom: 40 }}>
        <Button label={t('common.back')} variant="secondary" size="md" fullWidth={false} onPress={() => router.back()} />

        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 26, fontWeight: '700', letterSpacing: -0.3, color: colors.foreground }}>
            {data?.title ?? t('caseDetail.untitled')}
          </Text>
          <Text style={{ fontSize: 15, color: colors.muted }}>
            {data?.serviceType ?? t('caseDetail.serviceTypeUnavailable')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
            <StatusBadge status={status} />
            {data?.updatedAt ? (
              <Text style={{ fontSize: 12, color: colors.muted }}>
                {formatDisplayDate(data.updatedAt, language)}
              </Text>
            ) : null}
          </View>
        </View>

        {next ? (
          <View
            style={{
              borderRadius: radius.lg,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 14,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.muted }}>{t('cases.status')}</Text>
            <Text style={{ fontSize: 15, lineHeight: 21, color: colors.foreground }}>{next}</Text>
          </View>
        ) : null}

        <View style={{ gap: 12 }}>
          {TIMELINE.map((step, index) => {
            const reached = activeIndex >= index;
            return (
              <View key={step} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: reached ? siam.blue.DEFAULT : colors.border,
                  }}
                />
                <Text style={{ fontSize: 15, fontWeight: reached ? '600' : '400', color: reached ? colors.foreground : colors.muted }}>
                  {t(`cases.statusLabel.${step}`)}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={{ gap: 10 }}>
          <Button label={t('tracking.pageTitle')} onPress={() => router.push(`/client/tracking/${id}`)} />
          <Button label={t('tabs.documents')} variant="secondary" onPress={() => router.push('/(tabs)/documents')} />
          <SupportChatButton
            variant="secondary"
            label={t('support.aboutThisCase')}
            context={{
              source: 'booking',
              bookingId: String(id),
              service: mapToSupportServiceKey(data?.serviceType),
              caseTitle: data?.title,
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
