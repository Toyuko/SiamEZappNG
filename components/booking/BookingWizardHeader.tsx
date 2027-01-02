import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Bell, UserRound } from 'lucide-react-native';
import { Image, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeroStatusBar } from '../ui/HeroStatusBar';
import { t } from '../../lib/i18n/i18n';
import { heroGradient, iconSize, onHero, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useAuthStore } from '../../store/auth-store';
import { BookingStepper } from './BookingStepper';

const LOGO = require('../../assets/brand/siamez-logo-circle.png');

type BookingWizardHeaderProps = {
  step: 1 | 2 | 3 | 4;
  title?: string;
  subtitle?: string;
  showStepper?: boolean;
};

/**
 * Branded booking header — logo row, title, capsule stepper.
 */
export function BookingWizardHeader({
  step,
  title,
  subtitle,
  showStepper = true,
}: BookingWizardHeaderProps) {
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
        paddingTop: insets.top + spacing.compact,
        paddingBottom: spacing.cardPadding,
        paddingHorizontal: spacing.medium,
        overflow: 'hidden',
      }}
    >
      <HeroStatusBar />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -36,
          top: insets.top - 8,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: onHero.orbGold,
        }}
      />

      <View className="flex-row items-center justify-between" style={{ minHeight: 44 }}>
        <View className="flex-row items-center gap-2.5">
          <Image source={LOGO} style={{ width: 34, height: 34, borderRadius: 17 }} />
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

      <Text accessibilityRole="header" style={{ ...textStyles.display, marginTop: spacing.standard, color: onHero.text }}>
        {title ?? t('book.title')}
      </Text>
      <Text style={{ ...textStyles.body, marginTop: spacing.compact - 2, color: onHero.textMuted }}>
        {subtitle ?? t('book.selectServiceSubtitle')}
      </Text>

      {showStepper ? (
        <View style={{ marginTop: spacing.standard }}>
          <BookingStepper step={step} />
        </View>
      ) : null}
    </LinearGradient>
  );
}
