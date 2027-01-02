import { CloudOff } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { iconSize, radius, spacing, statusColors, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { Button } from './Button';

type ErrorStateProps = {
  label?: string;
  onRetry?: () => void;
  /** Render as a card inside a scroll view instead of filling the screen. */
  inline?: boolean;
};

export function ErrorState({ label, onRetry, inline = false }: ErrorStateProps) {
  const { colors, isDark } = useTheme();
  const tone = statusColors.error;

  const body = (
    <View
      accessibilityRole="alert"
      style={{
        alignItems: 'center',
        gap: spacing.stackSm,
        padding: spacing.section,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
      }}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark ? tone.bgDark : tone.bg,
        }}
      >
        <CloudOff size={iconSize.lg} color={isDark ? tone.fgDark : tone.fg} strokeWidth={1.8} />
      </View>
      <Text style={{ ...textStyles.bodyStrong, color: colors.foreground, textAlign: 'center' }}>
        {t('state.errorTitle')}
      </Text>
      <Text style={{ ...textStyles.label, fontWeight: '400', color: colors.muted, textAlign: 'center' }}>
        {label ?? t('state.errorBody')}
      </Text>
      {onRetry ? (
        <View style={{ alignSelf: 'stretch', marginTop: spacing.stackSm }}>
          <Button label={t('common.tryAgain')} onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );

  if (inline) {
    return body;
  }

  return (
    <View
      className="flex-1 justify-center"
      style={{ backgroundColor: colors.background, padding: spacing.screenPaddingX }}
    >
      {body}
    </View>
  );
}
