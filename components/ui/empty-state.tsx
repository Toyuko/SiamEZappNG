import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { radius, siam, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type EmptyStateProps = {
  label: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
};

export function EmptyState({ label, description, icon, action }: EmptyStateProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        paddingHorizontal: spacing.standard,
        paddingVertical: spacing.large,
        gap: spacing.stackSm,
      }}
    >
      {icon ? (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.stackSm,
            backgroundColor: isDark ? 'rgba(21,89,214,0.2)' : siam.blue.tint,
          }}
        >
          {icon}
        </View>
      ) : null}
      <Text style={{ textAlign: 'center', fontSize: 16, fontWeight: '600', color: colors.foreground }}>
        {label}
      </Text>
      {description ? (
        <Text style={{ textAlign: 'center', fontSize: 14, lineHeight: 20, color: colors.muted }}>
          {description}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.stackMd, width: '100%' }}>{action}</View> : null}
    </View>
  );
}
