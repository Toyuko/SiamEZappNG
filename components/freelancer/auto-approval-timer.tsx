import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { JobStatus } from '../../features/freelancer/freelancer.types';
import { t } from '../../lib/i18n/i18n';
import { getAutoApprovalRemainingMs, isAwaitingReviewStatus } from '../../lib/jobs/auto-approve';
import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type AutoApprovalTimerProps = {
  status: JobStatus;
  completionSubmittedAt?: string | null;
};

function formatCountdown(msRemaining: number) {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function AutoApprovalTimer({ status, completionSubmittedAt }: AutoApprovalTimerProps) {
  const { colors, isDark } = useTheme();
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (!completionSubmittedAt || !isAwaitingReviewStatus(status)) {
      return;
    }

    const tick = () => setRemainingMs(getAutoApprovalRemainingMs(completionSubmittedAt));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [completionSubmittedAt, status]);

  if (status === 'approved') {
    return (
      <View
        style={{
          backgroundColor: isDark ? 'rgba(34,197,94,0.12)' : 'rgba(22,163,74,0.08)',
          borderRadius: radius.sm,
          padding: spacing.cardPaddingCompact,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(34,197,94,0.35)' : 'rgba(22,163,74,0.25)',
        }}
      >
        <Text className="text-sm font-semibold" style={{ color: colors.success }}>
          {t('freelancer.jobApproved')}
        </Text>
      </View>
    );
  }

  if (!isAwaitingReviewStatus(status) || !completionSubmittedAt) {
    return null;
  }

  const expired = remainingMs <= 0;

  return (
    <View
      style={{
        backgroundColor: isDark ? 'rgba(251,191,36,0.12)' : 'rgba(245,158,11,0.10)',
        borderRadius: radius.sm,
        padding: spacing.cardPaddingCompact,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(251,191,36,0.4)' : 'rgba(245,158,11,0.35)',
        gap: spacing.stackSm,
      }}
    >
      <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
        {t('freelancer.autoApprovalCountdown')}
      </Text>
      <Text className="font-mono text-2xl font-bold" style={{ color: colors.warning }}>
        {expired ? t('freelancer.autoApprovalImminent') : formatCountdown(remainingMs)}
      </Text>
      <Text className="text-xs leading-5" style={{ color: colors.muted }}>
        {t('freelancer.autoApprovalHint')}
      </Text>
    </View>
  );
}
