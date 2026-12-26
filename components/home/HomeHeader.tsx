import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Bell, UserRound } from 'lucide-react-native';
import { Image, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../lib/i18n/i18n';
import { heroGradient, onHero, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { useAuthStore } from '../../store/auth-store';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');

type HomeHeaderProps = {
  title: string;
  subtitle: string;
};

/**
 * Blue brand header — logo, utilities, heading, and supporting line.
 */
export function HomeHeader({ title, subtitle }: HomeHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isGuest = useAuthStore((s) => s.isGuest);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  const openProfile = () => {
    if (isMember) {
      router.push('/profile');
      return;
    }
    router.push('/(tabs)/account');
  };

  const openNotifications = () => {
    if (isMember) {
      router.push('/(tabs)/cases');
      return;
    }
    router.push('/contact');
  };

  const titleParts = title.split(' EZ');
  const hasEzSplit = titleParts.length > 1 && title.toUpperCase().includes('EZ');

  return (
    <LinearGradient
      colors={[...heroGradient.colors]}
      start={heroGradient.start}
      end={heroGradient.end}
      style={{
        paddingTop: insets.top + spacing.compact,
        paddingBottom: spacing.standard,
        paddingHorizontal: spacing.screenPaddingX,
        overflow: 'hidden',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -40,
          top: insets.top - 10,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: onHero.orbGold,
        }}
      />

      <View style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.compact }}>
          <Image source={LOGO} style={{ width: 30, height: 30, borderRadius: 15 }} accessibilityIgnoresInvertColors />
          <Text style={{ ...textStyles.heading, fontWeight: '700', letterSpacing: -0.2, color: onHero.text }}>SiamEZ</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.header.notifications')}
            onPress={openNotifications}
            hitSlop={6}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Bell size={20} color={onHero.text} strokeWidth={1.8} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.header.profile')}
            onPress={openProfile}
            hitSlop={6}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <UserRound size={20} color={siam.yellow.DEFAULT} strokeWidth={1.8} />
          </Pressable>
        </View>
      </View>

      <View style={{ marginTop: 14, gap: 4, maxWidth: 340 }}>
        {hasEzSplit ? (
          <Text style={{ fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4, color: onHero.text }}>
            {titleParts[0]} <Text style={{ color: onHero.highlight }}>EZ</Text>
            {titleParts.slice(1).join(' EZ')}
          </Text>
        ) : (
          <Text style={{ fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4, color: onHero.text }}>
            {title}
          </Text>
        )}
        <Text style={{ ...textStyles.body, color: onHero.textMuted }} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
    </LinearGradient>
  );
}
