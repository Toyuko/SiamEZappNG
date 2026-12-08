import { memo } from 'react';
import { useRouter } from 'expo-router';
import { AlertCircle, ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import {
  caseProgressFraction,
  caseReference,
  caseStatusTone,
  needsClientAction,
} from '../../features/cases/case-progress';
import type { ClientCase } from '../../features/cases/cases.types';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t } from '../../lib/i18n/i18n';
import type { AppLanguage } from '../../lib/i18n/i18n';
import { elevation, iconSize, radius, spacing, statusColors, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { ProgressBar } from '../ui/ProgressBar';
import { StatusBadge } from '../ui/status-badge';

type CaseCardProps = {
  item: ClientCase;
  language: AppLanguage;
};

/** Case summary row: reference, service, status, progress and last update. */
function CaseCardImpl({ item, language }: CaseCardProps) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const tone = statusColors[caseStatusTone(item.status)];
  const actionNeeded = needsClientAction(item.status);
  const reference = caseReference(item);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${reference}`}
      accessibilityHint={t('cases.openHint')}
      onPress={() => router.push(`/cases/${encodeURIComponent(item.id)}`)}
      style={({ pressed }) => ({
        backgroundColor: colors.card,
        borderColor: actionNeeded ? (isDark ? tone.fgDark : tone.fg) : colors.border,
        borderWidth: 1,
        borderRadius: radius.xl,
        padding: spacing.cardPadding,
        gap: spacing.stackMd,
        opacity: pressed ? 0.9 : 1,
        ...(isDark ? null : elevation.raised),
      })}
    >
      <View className="flex-row items-start" style={{ gap: spacing.stackMd }}>
        <View className="min-w-0 flex-1" style={{ gap: 2 }}>
          <Text style={{ ...textStyles.overline, color: colors.muted }}>{reference}</Text>
          <Text numberOfLines={2} style={{ ...textStyles.bodyStrong, color: colors.foreground }}>
            {item.title}
          </Text>
          {item.serviceType && item.serviceType !== item.title ? (
            <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
              {item.serviceType}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={iconSize.md} color={colors.muted} />
      </View>

      <ProgressBar
        value={caseProgressFraction(item.status)}
        color={isDark ? tone.fgDark : tone.fg}
        accessibilityLabel={t('cases.progress')}
      />

      <View className="flex-row items-center justify-between" style={{ gap: spacing.stackSm }}>
        <StatusBadge status={item.status} compact />
        <Text style={{ ...textStyles.caption, color: colors.muted }}>
          {t('cases.updated', { date: formatDisplayDate(item.updatedAt, language) })}
        </Text>
      </View>

      {actionNeeded ? (
        <View
          className="flex-row items-center"
          style={{
            gap: spacing.stackSm,
            padding: spacing.stackSm + 2,
            borderRadius: radius.md,
            backgroundColor: isDark ? tone.bgDark : tone.bg,
          }}
        >
          <AlertCircle size={iconSize.sm} color={isDark ? tone.fgDark : tone.fg} />
          <Text style={{ ...textStyles.label, color: isDark ? tone.fgDark : tone.fg, flex: 1 }}>
            {t(`caseAction.${item.status}`)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export const CaseCard = memo(CaseCardImpl);
