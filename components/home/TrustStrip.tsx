import { Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';

const ITEMS = ['easyBooking', 'localExperts', 'trusted', 'support'] as const;

/** Quiet trust line. No icons, no card. */
export function TrustStrip() {
  const { colors } = useTheme();

  return (
    <Text style={{ fontSize: 12, lineHeight: 17, textAlign: 'center', color: colors.muted }}>
      {ITEMS.map((key) => t(`home.trustStrip.${key}`)).join('  ·  ')}
    </Text>
  );
}
