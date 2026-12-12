import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Bell, UserRound } from 'lucide-react-native';
import { Image, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeroStatusBar } from '../ui/HeroStatusBar';
import { t } from '../../lib/i18n/i18n';
import { heroGradient, iconSize, onHero, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useAuthStore } from '../../store/auth-store';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');

type ServicesPageHeaderProps = {
  /** Tighter header so the service directory can sit above the fold. */
  compact?: boolean;
};

/**
 * Branded blue Services header — logo, notifications, profile, title.
 */
export function ServicesPageHeader({ compact = false }: ServicesPageHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isGuest = useAuthStore((s) => s.isGuest);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  return (
    <LinearGradient
      colors={[...heroGradient.colors]}
      start={heroGradient.start}
      end={heroGradient.end}
      style={{
        paddingTop: insets.top + (compact ? spacing.micro : spacing.compact),
        paddingBottom: compact ? spacing.small : spacing.cardPadding,
        paddingHorizontal: spacing.medium,
        overflow: 'hidden',
      }}
    >
      <HeroStatusBar />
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

      <View className="flex-row items-center justify-between" style={{ minHeight: compact ? 40 : 44 }}>
        <View className="flex-row items-center gap-2.5">
          <Image source={LOGO} style={{ width: compact ? 32 : 36, height: compact ? 32 : 36, borderRadius: 18 }} />
          <Text style={{ ...textStyles.heading, fontWeight: '700', color: onHero.text }}>
            SiamEZ
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.header.notifications')}
            onPress={() => router.push(isMember ? '/(tabs)/cases' : '/contact')}
            style={({ pressed }) => ({
              width: touchTarget,
              height: touchTarget,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Bell size={iconSize.lg} color={onHero.text} strokeWidth={1.9} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.header.profile')}
            onPress={() => router.push(isMember ? '/profile' : '/(tabs)/account')}
            style={({ pressed }) => ({
              width: touchTarget,
              height: touchTarget,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <UserRound size={iconSize.lg} color={onHero.highlight} strokeWidth={1.9} />
          </Pressable>
        </View>
      </View>

      <Text
        accessibilityRole="header"
        style={{
          ...(compact ? textStyles.title : textStyles.display),
          marginTop: compact ? spacing.compact : spacing.standard,
          color: onHero.text,
        }}
      >
        {t('services.title')}
      </Text>
      <Text
        style={{
          ...(compact ? textStyles.label : textStyles.body),
          fontWeight: '400',
          marginTop: compact ? 2 : spacing.compact - 2,
          color: onHero.textMuted,
        }}
      >
        {t('services.subtitle')}
      </Text>
    </LinearGradient>
  );
}
