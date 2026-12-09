import { Inbox, type LucideIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { iconSize, radius, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { Button } from './Button';

type EmptyStateProps = {
  /** Headline. Kept as `label` for existing callers. */
  label: string;
  description?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ label, description, icon: Icon = Inbox, actionLabel, onAction }: EmptyStateProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      accessibilityRole="summary"
      style={{
        alignItems: 'center',
        paddingVertical: spacing.large,
        paddingHorizontal: spacing.section,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.border,
        backgroundColor: colors.card,
        gap: spacing.stackSm,
      }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark ? 'rgba(21,89,214,0.2)' : siam.blue.tint,
          marginBottom: spacing.micro,
        }}
      >
        <Icon size={iconSize.lg} color={colors.primary} strokeWidth={1.8} />
      </View>
      <Text style={{ ...textStyles.bodyStrong, color: colors.foreground, textAlign: 'center' }}>{label}</Text>
      {description ? (
        <Text style={{ ...textStyles.label, fontWeight: '400', color: colors.muted, textAlign: 'center' }}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ alignSelf: 'stretch', marginTop: spacing.stackSm }}>
          {/* Primary, not gold: gold is reserved for the screen's one conversion CTA. */}
          <Button label={actionLabel} variant="primary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
