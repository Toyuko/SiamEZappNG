import { ActivityIndicator, Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

export function LoadingState({ label }: { label?: string }) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('common.loading')}
      className="flex-1 items-center justify-center px-6"
      style={{ backgroundColor: colors.background, gap: spacing.stackMd, paddingVertical: spacing.sectionGap }}
    >
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={{ ...textStyles.body, color: colors.muted, textAlign: 'center' }}>
        {label ?? t('common.loading')}
      </Text>
    </View>
  );
}
