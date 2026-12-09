import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';

import {
  CASE_STAGES,
  needsClientAction,
  normalizeCaseStatus,
  stageState,
} from '../../features/cases/case-progress';
import { t } from '../../lib/i18n/i18n';
import { iconSize, radius, spacing, statusColors, surfaces, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/**
 * Three-stage vertical timeline: Submitted → In progress → Completed.
 * Static (no looping animation) — the current stage is marked by colour and a ring.
 */
export function CaseTimeline({ status }: { status: unknown }) {
  const { colors, isDark } = useTheme();
  const normalized = normalizeCaseStatus(status);
  const blocked = needsClientAction(status);
  const success = isDark ? statusColors.success.fgDark : statusColors.success.fg;
  const warn = isDark ? statusColors.error.fgDark : statusColors.error.fg;
  /** Glyph on a solid status dot: white in light themes, the deep tone on the pale dark-theme fill. */
  const onSuccess = isDark ? statusColors.success.bgDark : surfaces.white;

  if (normalized === 'cancelled') {
    return <Text style={{ ...textStyles.body, color: colors.muted }}>{t('caseNext.cancelled')}</Text>;
  }

  return (
    <View accessibilityRole="list">
      {CASE_STAGES.map((stage, index) => {
        const state = stageState(index, normalized);
        const isLast = index === CASE_STAGES.length - 1;
        const isCurrent = state === 'current';
        const activeColor = isCurrent && blocked ? warn : colors.primary;
        const dotColor = state === 'done' ? success : isCurrent ? activeColor : colors.card;
        const labelColor = state === 'upcoming' ? colors.muted : colors.foreground;

        return (
          <View
            key={stage}
            accessible
            accessibilityLabel={`${t(`caseStage.${stage}`)} — ${t(`caseStageState.${state}`)}`}
            className="flex-row"
            style={{ gap: spacing.stackMd }}
          >
            <View style={{ alignItems: 'center', width: 28 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: radius.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: dotColor,
                  borderWidth: state === 'upcoming' ? 1.5 : isCurrent ? 4 : 0,
                  borderColor: state === 'upcoming' ? colors.border : `${activeColor}33`,
                }}
              >
                {state === 'done' ? (
                  <Check size={iconSize.sm} color={onSuccess} strokeWidth={3} />
                ) : isCurrent ? (
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: surfaces.white }} />
                ) : (
                  <Text style={{ ...textStyles.caption, fontWeight: '600', color: colors.muted }}>{index + 1}</Text>
                )}
              </View>
              {!isLast ? (
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    minHeight: 28,
                    marginVertical: 4,
                    borderRadius: 1,
                    backgroundColor: state === 'done' ? success : colors.border,
                  }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingBottom: isLast ? 0 : spacing.standard, paddingTop: 3 }}>
              <Text style={{ ...textStyles.bodyStrong, color: labelColor }}>{t(`caseStage.${stage}`)}</Text>
              <Text style={{ ...textStyles.caption, color: colors.muted, marginTop: 2 }}>
                {isCurrent && blocked ? t('caseStage.waitingOnYou') : t(`caseStage.${stage}Hint`)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
