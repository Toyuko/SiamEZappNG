import { Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import type { TrackingHistoryEntry, TrackingStatus } from '../../types/tracking';
import type { TrackingStep } from '../../lib/jobs/tracking-steps';
import { getTrackingStepIndex } from '../../lib/jobs/tracking-steps';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { iconSize, radius, spacing, statusColors, surfaces, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

import { TrackingAttachmentView } from './TrackingAttachmentView';

type StepState = 'completed' | 'active' | 'pending';

type TrackingStepperProps = {
  steps: TrackingStep[];
  currentStatus: TrackingStatus | null;
  trackingHistory?: TrackingHistoryEntry[];
  notes?: string | null;
  emptyMessage?: string;
};

function historyByStatus(history: TrackingHistoryEntry[]): Map<TrackingStatus, TrackingHistoryEntry> {
  const map = new Map<TrackingStatus, TrackingHistoryEntry>();
  for (const entry of history) {
    map.set(entry.status, entry);
  }
  return map;
}

function formatTimestamp(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale === 'th' ? 'th-TH' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const DOT_SIZE = 32;

/** Screen-reader state names shared with CaseTimeline. */
const STATE_KEY: Record<StepState, string> = {
  completed: 'caseStageState.done',
  active: 'caseStageState.current',
  pending: 'caseStageState.upcoming',
};

/** Static ring — the previous infinite pulse loop kept the UI thread busy for as long as tracking was open. */
function ActiveStepDot({ color, ring }: { color: string; ring: string }) {
  return (
    <View
      style={{
        width: DOT_SIZE,
        height: DOT_SIZE,
        borderRadius: radius.full,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: ring,
      }}
    >
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: radius.full,
          backgroundColor: surfaces.white,
        }}
      />
    </View>
  );
}

export function TrackingStepper({
  steps,
  currentStatus,
  trackingHistory = [],
  notes,
  emptyMessage,
}: TrackingStepperProps & { emptyMessage?: string }) {
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);

  if (steps.length === 0) {
    return (
      <View
        style={{
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.cardPaddingCompact,
        }}
      >
        <Text style={{ ...textStyles.body, textAlign: 'center', color: colors.muted }}>
          {emptyMessage}
        </Text>
      </View>
    );
  }

  // Same tones as status badges: done = success, current = info (brand blue), upcoming = neutral.
  const success = isDark ? statusColors.success.fgDark : statusColors.success.fg;
  /** Glyph on a solid success dot: white in light themes, the deep tone on the pale dark-theme fill. */
  const onSuccess = isDark ? statusColors.success.bgDark : surfaces.white;
  const currentRing = isDark ? statusColors.info.bgDark : statusColors.info.bg;
  const noteFill = isDark ? statusColors.info.bgDark : statusColors.info.bg;

  const historyMap = historyByStatus(trackingHistory);
  const currentIndex = getTrackingStepIndex(steps, currentStatus);
  const resolvedIndex = currentIndex < 0 ? 0 : currentIndex;

  function stepState(index: number, stepKey: TrackingStatus): StepState {
    if (stepKey === currentStatus) {
      return 'active';
    }
    if (index < resolvedIndex) {
      return 'completed';
    }
    if (historyMap.has(stepKey) && stepKey !== currentStatus) {
      return 'completed';
    }
    return 'pending';
  }

  return (
    <View style={{ gap: spacing.stackMd }}>
      {steps.map((step, index) => {
        const state = stepState(index, step.key);
        const entry = historyMap.get(step.key);
        const isCompleted = state === 'completed';
        const isActive = state === 'active';
        const label = language === 'th' ? step.th : step.en;
        const subLabel = language === 'th' ? step.en : step.th;

        return (
          <View
            key={step.key}
            accessible
            accessibilityLabel={`${index + 1}/${steps.length} ${label} — ${t(STATE_KEY[state])}`}
            className="flex-row items-start"
            style={{ gap: spacing.stackMd }}
          >
            <View className="items-center">
              {isActive ? (
                <ActiveStepDot color={colors.primary} ring={currentRing} />
              ) : (
                <View
                  style={{
                    width: DOT_SIZE,
                    height: DOT_SIZE,
                    borderRadius: radius.full,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isCompleted ? success : colors.card,
                    borderWidth: isCompleted ? 0 : 1,
                    borderColor: colors.border,
                  }}
                >
                  {isCompleted ? (
                    <Check size={iconSize.sm} color={onSuccess} strokeWidth={2.5} />
                  ) : (
                    <Text style={{ ...textStyles.caption, fontWeight: '600', color: colors.muted }}>
                      {index + 1}
                    </Text>
                  )}
                </View>
              )}
              {index < steps.length - 1 ? (
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    minHeight: 32,
                    marginTop: 4,
                    backgroundColor: index < resolvedIndex ? success : colors.border,
                  }}
                />
              ) : null}
            </View>

            <View style={{ flex: 1, paddingBottom: spacing.stackMd }}>
              <Text
                style={{
                  ...textStyles.bodyStrong,
                  color: isActive ? colors.primary : isCompleted ? colors.foreground : colors.muted,
                }}
              >
                {label}
              </Text>
              <Text style={{ ...textStyles.caption, color: colors.muted }}>{subLabel}</Text>
              {entry ? (
                <Text style={{ ...textStyles.caption, marginTop: spacing.micro, color: colors.muted }}>
                  {formatTimestamp(entry.createdAt, language)}
                </Text>
              ) : null}
              {entry?.note ? (
                <View
                  style={{
                    marginTop: spacing.stackSm,
                    borderRadius: radius.sm,
                    backgroundColor: noteFill,
                    padding: spacing.stackSm,
                  }}
                >
                  <Text style={{ ...textStyles.caption, color: colors.foreground }}>
                    {entry.note}
                  </Text>
                </View>
              ) : null}
              {entry?.attachmentUrl ? (
                <TrackingAttachmentView
                  attachmentUrl={entry.attachmentUrl}
                  attachmentName={entry.attachmentName}
                />
              ) : null}
            </View>
          </View>
        );
      })}

      {notes && !trackingHistory.some((entry) => entry.note === notes) ? (
        <View
          style={{
            borderRadius: radius.sm,
            backgroundColor: noteFill,
            padding: spacing.cardPaddingCompact,
          }}
        >
          <Text style={{ ...textStyles.label, color: colors.foreground }}>{t('tracking.remark')}</Text>
          <Text style={{ ...textStyles.caption, marginTop: spacing.micro, color: colors.foreground }}>
            {notes}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
