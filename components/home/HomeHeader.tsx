import { useRouter } from 'expo-router';
import { Bell, UserRound } from 'lucide-react-native';
import { Image, Pressable, Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');

const ICON_BUTTON = 36;

export function HomeHeader() {
  const router = useRouter();
  const { colors } = useTheme();
  const isGuest = useAuthStore((s) => s.isGuest);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  const openProfile = () => {
    if (isMember) {
      router.push('/(tabs)/profile');
      return;
    }
    router.push('/(tabs)/account');
  };

  const openNotifications = () => {
    if (isMember) {
      router.push('/(tabs)/cases');
      return;
    }
    router.push('/(tabs)/contact');
  };

  return (
    <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Image
          source={LOGO}
          style={{ width: 28, height: 28, borderRadius: 14 }}
          accessibilityIgnoresInvertColors
        />
        <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.3, color: colors.foreground }}>SiamEZ</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.header.notifications')}
          onPress={openNotifications}
          hitSlop={6}
          style={({ pressed }) => ({
            width: ICON_BUTTON,
            height: ICON_BUTTON,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Bell size={21} color={colors.foreground} strokeWidth={1.75} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.header.profile')}
          onPress={openProfile}
          hitSlop={6}
          style={({ pressed }) => ({
            width: ICON_BUTTON,
            height: ICON_BUTTON,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <UserRound size={21} color={siam.blue.DEFAULT} strokeWidth={1.75} />
        </Pressable>
      </View>
    </View>
  );
}
