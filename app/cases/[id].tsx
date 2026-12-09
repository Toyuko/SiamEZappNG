import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarClock,
  Camera,
  CreditCard,
  ExternalLink,
  FileText,
  FolderOpen,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react-native';

import { CaseTimeline } from '../../components/cases/CaseTimeline';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/error-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { SkeletonList } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/status-badge';
import { outstandingInvoices } from '../../features/cases/case-normalize';
import { caseNextStepKey, caseReference, needsClientAction, normalizeCaseStatus } from '../../features/cases/case-progress';
import type { CaseDocument } from '../../features/cases/cases.types';
import { SupportChatButton, isChatwootEnabled, mapToSupportServiceKey } from '../../features/support';
import { useCase } from '../../hooks/use-case';
import { useDocumentCapture } from '../../hooks/use-document-capture';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t, type AppLanguage } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { elevation, iconSize, iconWell, radius, siam, spacing, statusColors, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

const WHATSAPP_URL = 'https://wa.me/66643438768';

function Panel({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.xl,
        padding: spacing.cardPadding,
        gap: spacing.stackMd,
        ...(isDark ? null : elevation.raised),
      }}
    >
      <View className="flex-row items-center" style={{ gap: spacing.stackSm }}>
        <Icon size={iconSize.md} color={colors.primary} strokeWidth={2} />
        <Text accessibilityRole="header" style={{ ...textStyles.heading, color: colors.foreground }}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function formatAmount(amount: number, currency: string, language: string) {
  try {
    return new Intl.NumberFormat(language === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function DocumentLine({ doc, language }: { doc: CaseDocument; language: AppLanguage }) {
  const { colors } = useTheme();
  const open = () => {
    if (!doc.url) {
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint'));
      return;
    }
    void Linking.openURL(doc.url).catch(() =>
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint')),
    );
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={doc.name}
      onPress={open}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.stackSm,
        minHeight: 44,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <FileText size={iconSize.sm} color={colors.muted} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} style={{ ...textStyles.label, color: colors.foreground }}>
          {doc.name}
        </Text>
        {doc.createdAt ? (
          <Text style={{ ...textStyles.caption, color: colors.muted }}>{formatDisplayDate(doc.createdAt, language)}</Text>
        ) : null}
      </View>
      <ExternalLink size={iconSize.sm} color={colors.muted} />
    </Pressable>
  );
}

export default function CaseDetailScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const caseId = String(id ?? '');
  const language = useLanguageStore((state) => state.language);
  const isGuest = useAuthStore((state) => state.isGuest);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { data, isLoading, isError, refetch, error, isRefetching } = useCase(caseId);
  const capture = useDocumentCapture({ caseId, confirmOnSuccess: true });

  useEffect(() => {
    if (isGuest || !accessToken) {
      router.replace('/(auth)/login');
    }
  }, [accessToken, isGuest, router]);

  const owed = useMemo(() => (data ? outstandingInvoices(data) : []), [data]);

  const onRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/cases');
    }
  }, [router]);

  if (isError && !data) {
    return (
      <ErrorState
        label={error instanceof Error ? error.message : t('caseDetail.loadError')}
        onRetry={() => void refetch()}
      />
    );
  }

  const status = normalizeCaseStatus(data?.status);
  const actionNeeded = needsClientAction(status);
  const docsNeeded = status === 'pending_docs';
  const warn = isDark ? statusColors.error.fgDark : statusColors.error.fg;
  const documents = data?.documents ?? [];

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right']} style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.screenPaddingX, gap: spacing.standard, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <PageHeader
          title={data?.title ?? t('caseDetail.title')}
          subtitle={isLoading && !data ? t('caseDetail.loading') : t('caseDetail.subtitle')}
          onBack={goBack}
          backLabel={t('tabs.cases')}
        />

        {!data ? (
          <SkeletonList count={3} lines={3} />
        ) : (
          <>
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: actionNeeded ? warn : colors.border,
                borderWidth: 1,
                borderRadius: radius.xl,
                padding: spacing.cardPadding,
                gap: spacing.stackMd,
                ...(isDark ? null : elevation.raised),
              }}
            >
              <View className="flex-row items-center justify-between" style={{ gap: spacing.stackSm }}>
                <View style={{ gap: 2, flex: 1 }}>
                  <Text style={{ ...textStyles.overline, color: colors.muted }}>{t('caseDetail.reference')}</Text>
                  <Text selectable style={{ ...textStyles.title, color: colors.foreground }}>
                    {caseReference(data)}
                  </Text>
                </View>
                <StatusBadge status={status} />
              </View>
              <View className="flex-row flex-wrap" style={{ gap: spacing.large }}>
                {data.createdAt ? (
                  <View style={{ gap: 2 }}>
                    <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('caseDetail.submitted')}</Text>
                    <Text style={{ ...textStyles.label, color: colors.foreground }}>
                      {formatDisplayDate(data.createdAt, language)}
                    </Text>
                  </View>
                ) : null}
                <View style={{ gap: 2 }}>
                  <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('cases.lastUpdated')}</Text>
                  <Text style={{ ...textStyles.label, color: colors.foreground }}>
                    {formatDisplayDate(data.updatedAt, language)}
                  </Text>
                </View>
              </View>
            </View>

            <Panel title={t('caseDetail.nextSteps')} icon={ArrowRight}>
              <Text style={{ ...textStyles.body, color: colors.foreground }}>{t(caseNextStepKey(status))}</Text>
            </Panel>

            <Panel title={t('caseDetail.progress')} icon={CalendarClock}>
              <CaseTimeline status={status} />
            </Panel>

            {owed.length > 0 ? (
              <Panel title={t('caseDetail.payment')} icon={CreditCard}>
                {owed.map((invoice) => (
                  <View key={invoice.id} style={{ gap: 2 }}>
                    <Text style={{ ...textStyles.title, color: colors.foreground }}>
                      {formatAmount(invoice.amount, invoice.currency, language)}
                    </Text>
                    <Text style={{ ...textStyles.caption, color: invoice.status === 'rejected' ? warn : colors.muted }}>
                      {invoice.status === 'rejected'
                        ? t('caseDetail.paymentRejected')
                        : invoice.dueDate
                          ? t('caseDetail.paymentDue', { date: formatDisplayDate(invoice.dueDate, language) })
                          : t('caseDetail.paymentHint')}
                    </Text>
                  </View>
                ))}
                <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('caseDetail.paymentHow')}</Text>
              </Panel>
            ) : null}

            <Panel title={t('caseDetail.documents')} icon={FileText}>
              {documents.length === 0 ? (
                <Text style={{ ...textStyles.body, color: docsNeeded ? warn : colors.muted }}>
                  {docsNeeded ? t('caseDetail.documentsRequested') : t('caseDetail.noDocuments')}
                </Text>
              ) : (
                <View>
                  {documents.map((doc) => (
                    <DocumentLine key={doc.id} doc={doc} language={language} />
                  ))}
                </View>
              )}

              {capture.isUploading ? (
                <View
                  className="flex-row items-center"
                  style={{
                    gap: spacing.stackMd,
                    padding: spacing.stackMd,
                    borderRadius: radius.md,
                    backgroundColor: isDark ? iconWell.dark : iconWell.light,
                  }}
                >
                  <ActivityIndicator color={colors.primary} />
                  <Text numberOfLines={1} style={{ ...textStyles.label, color: colors.foreground, flex: 1 }}>
                    {t('documents.uploading', { name: capture.uploadingName ?? '' })}
                  </Text>
                </View>
              ) : null}

              <View className="flex-row" style={{ gap: spacing.stackSm }}>
                <View className="flex-1">
                  <Button
                    label={t('documents.fromFiles')}
                    variant={docsNeeded ? 'accent' : 'secondary'}
                    gradient={docsNeeded}
                    size="md"
                    icon={<FolderOpen size={iconSize.sm} color={docsNeeded ? siam.blue.navy : colors.primary} />}
                    disabled={capture.isUploading}
                    onPress={() => void capture.pickFile()}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label={t('documents.fromCamera')}
                    variant="secondary"
                    size="md"
                    icon={<Camera size={iconSize.sm} color={colors.primary} />}
                    disabled={capture.isUploading}
                    onPress={() => void capture.takePhoto()}
                  />
                </View>
              </View>
              <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('documents.acceptedTypes')}</Text>
            </Panel>

            <Panel title={t('caseDetail.help')} icon={MessageCircle}>
              <View style={{ gap: spacing.stackSm }}>
                {isChatwootEnabled() ? (
                  <SupportChatButton
                    variant="secondary"
                    label={t('support.aboutThisCase')}
                    context={{
                      source: 'booking',
                      bookingId: caseId,
                      service: mapToSupportServiceKey(data.serviceSlug ?? data.serviceType),
                      caseTitle: data.title,
                    }}
                  />
                ) : null}
                <Button
                  label={t('book.chatWhatsApp')}
                  variant="secondary"
                  size="md"
                  onPress={() => void Linking.openURL(WHATSAPP_URL).catch(() => undefined)}
                />
              </View>
            </Panel>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
