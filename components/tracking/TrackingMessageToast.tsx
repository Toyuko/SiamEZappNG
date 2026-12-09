import { Pressable, Text, View } from 'react-native';
import { MessageCircle, X } from 'lucide-react-native';

import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { elevation, iconSize, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import type { TrackingMessageToast } from '../../hooks/use-job-tracking-realtime';

type TrackingMessageToastProps = {
  toast: TrackingMessageToast;
  onDismiss: () => void;
};

export function TrackingMessageToastBanner({ toast, onDismiss }: TrackingMessageToastProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.compact,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.card,
        paddingHorizontal: spacing.standard,
        paddingVertical: spacing.small,
        ...(isDark ? null : elevation.overlay),
      }}
    >
      <MessageCircle size={iconSize.sm} color={colors.primary} strokeWidth={2} style={{ marginTop: 2 }} />
      <Text style={{ ...textStyles.bodyStrong, flex: 1, color: colors.foreground }}>
        {toast.message}
      </Text>
      <Pressable
        onPress={onDismiss}
        hitSlop={(touchTarget - iconSize.sm) / 2}
        accessibilityRole="button"
        accessibilityLabel={t('common.dismissNotification')}
      >
        <X size={iconSize.sm} color={colors.muted} strokeWidth={2} />
      </Pressable>
    </View>
  );
}
