import { CalendarCheck2, Headset, ShieldCheck, Users } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

const ITEMS = [
  { key: 'easyBooking', Icon: CalendarCheck2 },
  { key: 'localExperts', Icon: Users },
  { key: 'trusted', Icon: ShieldCheck },
  { key: 'support', Icon: Headset },
] as const;

export function TrustStrip() {
  const { colors } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        borderRadius: radius.lg,
        backgroundColor: colors.card,
        paddingVertical: 12,
        paddingHorizontal: 6,
      }}
    >
      {ITEMS.map(({ key, Icon }, index) => (
        <View
          key={key}
          style={{
            flex: 1,
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 4,
            borderRightWidth: index < ITEMS.length - 1 ? 1 : 0,
            borderRightColor: colors.border,
          }}
        >
          <Icon size={15} color={siam.blue.DEFAULT} strokeWidth={1.9} />
          <Text
            numberOfLines={2}
            style={{ fontSize: 10, lineHeight: 13, textAlign: 'center', fontWeight: '600', color: colors.muted }}
          >
            {t(`home.trustStrip.${key}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}
