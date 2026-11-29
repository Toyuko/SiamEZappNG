import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import type { ClientCase } from '../../features/cases/cases.types';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { StatusBadge } from '../ui/status-badge';

const PROGRESS: Record<string, number> = {
  NEW: 0.28,
  WAITING_CLIENT: 0.55,
  IN_PROGRESS: 0.72,
  COMPLETED: 1,
};

export function caseNextStep(status: string): string {
  if (status === 'NEW' || status === 'IN_PROGRESS' || status === 'WAITING_CLIENT' || status === 'COMPLETED') {
    return t(`cases.nextStep.${status}`);
  }
  return '';
}

type RequestCardProps = {
  item: ClientCase;
  compact?: boolean;
};

export function RequestCard({ item, compact = false }: RequestCardProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const progress = PROGRESS[item.status] ?? 0.4;
  const next = caseNextStep(item.status);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${t('home.active.view')}`}
      onPress={() => router.push(`/cases/${item.id}`)}
      style={({ pressed }) => ({
        opacity: pressed ? 0.9 : 1,
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 14,
        paddingVertical: compact ? 12 : 14,
        gap: 8,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: colors.foreground }}>
            {item.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 13, color: colors.muted }}>
            {item.serviceType}
          </Text>
        </View>
        <StatusBadge status={item.status} />
      </View>

      <View style={{ height: 3, borderRadius: 2, backgroundColor: siam.blue.tint, overflow: 'hidden' }}>
        <View style={{ width: `${progress * 100}%`, height: 3, backgroundColor: siam.blue.DEFAULT }} />
      </View>

      {next ? (
        <Text numberOfLines={compact ? 2 : 3} style={{ fontSize: 13, lineHeight: 18, color: colors.foreground }}>
          {next}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: colors.muted }}>{formatDisplayDate(item.updatedAt, language)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>{t('home.active.view')}</Text>
          <ChevronRight size={16} color={colors.primary} strokeWidth={2.2} />
        </View>
      </View>
    </Pressable>
  );
}
