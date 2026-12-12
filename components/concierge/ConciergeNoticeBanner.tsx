import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Text, View } from 'react-native';

import type { ConciergeChatNotice } from '../../features/concierge/concierge.types';
import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { iconSize, radius, spacing, statusColors, textStyles } from '../../lib/theme/tokens';
import { Icon } from '../ui/Icon';

/** Tells the customer the last reply was degraded or missing. Sits above the composer. */
export function ConciergeNoticeBanner({ notice }: { notice: ConciergeChatNotice | null }) {
  const { isDark } = useTheme();
  const tone = statusColors.pending;
  const fg = isDark ? tone.fgDark : tone.fg;
  const text = notice ? t(`concierge.notices.${notice}`) : null;

  // accessibilityLiveRegion does nothing on iOS.
  useEffect(() => {
    if (text && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  // The wrapper stays mounted so screen readers register the live region before its text changes.
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole={Platform.OS === 'android' ? 'alert' : undefined}>
      {text ? (
        <View
          testID="concierge-notice"
          className="flex-row items-start"
          style={{
            gap: spacing.compact,
            marginHorizontal: spacing.small,
            marginBottom: spacing.compact,
            padding: spacing.small,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: fg,
            backgroundColor: isDark ? tone.bgDark : tone.bg,
          }}
        >
          <Icon name="information-circle-outline" size={iconSize.md} color={fg} />
          <Text style={{ ...textStyles.body, flex: 1, color: fg }}>{text}</Text>
        </View>
      ) : null}
    </View>
  );
}
