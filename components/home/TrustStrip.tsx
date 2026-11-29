import { CalendarCheck2, Headset, ShieldCheck, Users } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

const ITEMS = [
  { key: 'easyBooking', Icon: CalendarCheck2 },
  { key: 'localExperts', Icon: Users },
  { key: 'trusted', Icon: ShieldCheck },
  { key: 'support', Icon: Headset },
] as const;

/** Quiet trust row — no card, no extra headline. */
export function TrustStrip() {
  const { colors } = useTheme();

  return (
    <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
      {ITEMS.map(({ key, Icon }) => (
        <View key={key} style={{ flex: 1, alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Icon size={16} color={siam.blue.DEFAULT} strokeWidth={2} />
          <Text
            numberOfLines={2}
            style={{ fontSize: 11, lineHeight: 14, textAlign: 'center', color: colors.muted }}
          >
            {t(`home.trustStrip.${key}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}
