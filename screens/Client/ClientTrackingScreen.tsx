import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused, useRouter } from 'expo-router';

import { ReviewBottomSheet } from '../../components/ReviewBottomSheet';
import { Button } from '../../components/ui/Button';
import { ClientApprovalBanner } from '../../components/tracking/ClientApprovalBanner';
import { LiveIndicator } from '../../components/tracking/LiveIndicator';
import { TrackingMessageToastBanner } from '../../components/tracking/TrackingMessageToast';
import { TrackingStepper } from '../../components/tracking/TrackingStepper';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { SupportChatButton } from '../../features/support';
import { useClientJobTracking } from '../../hooks/use-client-job-tracking';
import { useJobTrackingRealtime } from '../../hooks/use-job-tracking-realtime';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { isAwaitingReviewStatus } from '../../lib/jobs/auto-approve';
import { isReviewEligible } from '../../lib/jobs/review-eligibility';
import { reviewDismissedKey, reviewSubmittedKey } from '../../lib/jobs/review-storage';
import { onHero, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { approveClientJob } from '../../services/trackingApi';
import { useAuthStore } from '../../store/auth-store';

type ClientTrackingScreenProps = {
  jobId: string;
};

export function ClientTrackingScreen({ jobId }: ClientTrackingScreenProps) {
  const router = useRouter();
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/cases');
  }, [router]);
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const { isGuest, accessToken } = useAuthStore();
  const isFocused = useIsFocused();
  const { data, isLoading, isError, refetch, error, isRefetching } = useClientJobTracking(jobId);
  const { isLive, toasts, dismissToast } = useJobTrackingRealtime({
    jobId,
    role: 'client',
    enabled: isFocused && !isLoading && !isError && Boolean(data),
  });
  const [confirming, setConfirming] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [reviewSheetVisible, setReviewSheetVisible] = useState(false);
  const [reviewDismissed, setReviewDismissed] = useState(false);
  const [hasSubmittedReview, setHasSubmittedReview] = useState(false);
  const [reviewPrefsLoaded, setReviewPrefsLoaded] = useState(false);
  const wasReviewEligibleRef = useRef(false);

  useEffect(() => {
    if (isGuest || !accessToken) {
      router.replace('/(auth)/login');
    }
  }, [accessToken, isGuest, router]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [submitted, dismissed] = await Promise.all([
        AsyncStorage.getItem(reviewSubmittedKey(jobId)),
        AsyncStorage.getItem(reviewDismissedKey(jobId)),
      ]);
      if (cancelled) {
        return;
      }
      if (submitted === '1') {
        setHasSubmittedReview(true);
      }
      if (dismissed === '1') {
        setReviewDismissed(true);
      }
      setReviewPrefsLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const reviewEligible = data
    ? isReviewEligible(data.job.status, data.job.trackingStatus)
    : false;

  useEffect(() => {
    if (!data || !reviewPrefsLoaded || hasSubmittedReview) {
      return;
    }
    if (reviewEligible && !wasReviewEligibleRef.current && !reviewDismissed) {
      setReviewSheetVisible(true);
    }
    wasReviewEligibleRef.current = reviewEligible;
  }, [data, reviewEligible, reviewDismissed, hasSubmittedReview, reviewPrefsLoaded]);

  const onRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  async function handleApprove() {
    setConfirming(true);
    setApproveError(null);
    try {
      await approveClientJob(jobId);
      await refetch();
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : t('tracking.approveFailed'));
    } finally {
      setConfirming(false);
    }
  }

  const handleReviewClose = useCallback(() => {
    setReviewSheetVisible(false);
    if (!hasSubmittedReview) {
      setReviewDismissed(true);
      void AsyncStorage.setItem(reviewDismissedKey(jobId), '1');
    }
  }, [hasSubmittedReview, jobId]);

  const handleReviewSubmitted = useCallback(() => {
    setHasSubmittedReview(true);
    setReviewSheetVisible(false);
    void AsyncStorage.setItem(reviewSubmittedKey(jobId), '1');
  }, [jobId]);

  const showLeaveReviewCta = reviewEligible && reviewDismissed && !hasSubmittedReview;

  if (isLoading) {
    return <LoadingState label={t('tracking.clientLoading')} />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        label={error instanceof Error ? error.message : t('tracking.clientLoadError')}
        onRetry={() => void refetch()}
      />
    );
  }

  const { job, steps, trackingHistory, isTrackable } = data;
  // Show the step name ("DLT Exam & Processing"), not the raw enum ("DLT_EXAM_PREP").
  const currentStep = steps?.find((step) => step.key === job.trackingStatus);
  const currentStatusLabel = currentStep
    ? language === 'th'
      ? currentStep.th
      : currentStep.en
    : (job.trackingStatus ?? '—');
  const showApprovalBanner =
    isAwaitingReviewStatus(job.status) &&
    job.trackingStatus === 'DELIVERED' &&
    job.completionSubmittedAt != null;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      {toasts.length > 0 ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: showApprovalBanner ? 72 : 8,
            left: 16,
            right: 16,
            zIndex: 20,
            gap: 8,
          }}
        >
          {toasts.map((toast) => (
            <TrackingMessageToastBanner
              key={toast.id}
              toast={toast}
              onDismiss={() => dismissToast(toast.id)}
            />
          ))}
        </View>
      ) : null}

      {showApprovalBanner && job.completionSubmittedAt ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 }}>
          <ClientApprovalBanner
            completionSubmittedAt={job.completionSubmittedAt}
            onConfirm={() => void handleApprove()}
            confirming={confirming}
            error={approveError}
          />
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: spacing.sectionGap, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.link} />}
      >
        <PageHeader
          title={job.title}
          subtitle={
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.small - 2 }}>
              <Text style={{ ...textStyles.body, color: onHero.textMuted }}>
                {t('tracking.pageTitle')}
              </Text>
              <Text style={{ ...textStyles.caption, color: onHero.textMuted }}>#{job.id}</Text>
              <LiveIndicator active={isLive} />
            </View>
          }
          onBack={handleBack}
          backLabel={t('tracking.backToPortal')}
          rightSlot={
            <Pressable
              onPress={() => router.push(`/client/chat/${jobId}`)}
              accessibilityRole="button"
              accessibilityLabel={t('tracking.openChat')}
              style={{
                minHeight: touchTarget,
                justifyContent: 'center',
                paddingHorizontal: spacing.small,
                borderRadius: radius.full,
                backgroundColor: onHero.chipFill,
                borderWidth: 1,
                borderColor: onHero.ghostBorder,
              }}
            >
              <Text maxFontSizeMultiplier={1.4} style={{ ...textStyles.caption, fontWeight: '700', color: onHero.text }}>
                {t('tracking.openChat')}
              </Text>
            </Pressable>
          }
        />

        <Card>
          {job.service ? (
            <Text className="text-xs uppercase tracking-wide" style={{ color: colors.muted }}>
              {t('tracking.serviceName')}: {job.service.name}
            </Text>
          ) : null}
          {job.freelancer ? (
            <Text className="mt-2 text-sm" style={{ color: colors.foreground }}>
              {t('tracking.assignedFreelancer')}: {job.freelancer.displayName}
            </Text>
          ) : (
            <Text className="mt-2 text-sm" style={{ color: colors.muted }}>
              {t('tracking.freelancerPending')}
            </Text>
          )}
          <Text className="mt-2 text-xs" style={{ color: colors.muted }}>
            {t('tracking.currentStatus')}: {currentStatusLabel}
          </Text>
        </Card>

        {job.status === 'approved' ? (
          <View
            style={{
              borderRadius: 12,
              backgroundColor: `${colors.success}18`,
              padding: spacing.cardPaddingCompact,
            }}
          >
            <Text className="text-sm font-semibold" style={{ color: colors.success }}>
              {t('tracking.jobApproved')}
            </Text>
          </View>
        ) : null}

        {isTrackable && steps ? (
          <Card>
            <Text className="mb-4 text-base font-semibold" style={{ color: colors.foreground }}>
              {t('tracking.timelineTitle')}
            </Text>
            <TrackingStepper
              steps={steps}
              currentStatus={job.trackingStatus}
              trackingHistory={trackingHistory}
              emptyMessage={t('tracking.noHistoryYet')}
            />
            {showLeaveReviewCta ? (
              <View style={{ marginTop: spacing.stackLg, paddingTop: spacing.stackMd }}>
                <Button
                  label={t('tracking.leaveReview')}
                  onPress={() => setReviewSheetVisible(true)}
                />
              </View>
            ) : null}
          </Card>
        ) : (
          <Card>
            <Text className="text-sm leading-5" style={{ color: colors.muted }}>
              {t('tracking.notTrackable')}
            </Text>
            {showLeaveReviewCta ? (
              <View style={{ marginTop: spacing.stackLg, paddingTop: spacing.stackMd }}>
                <Button
                  label={t('tracking.leaveReview')}
                  onPress={() => setReviewSheetVisible(true)}
                />
              </View>
            ) : null}
          </Card>
        )}

        <SupportChatButton
          variant="secondary"
          context={{
            source: 'job',
            jobId,
            service: 'general',
          }}
        />
      </ScrollView>

      <ReviewBottomSheet
        visible={reviewSheetVisible}
        jobId={jobId}
        freelancerName={job.freelancer?.displayName}
        onClose={handleReviewClose}
        onSubmitted={handleReviewSubmitted}
      />
    </SafeAreaView>
  );
}
