import { useRouter } from 'expo-router';
import {
  Car,
  FileText,
  Heart,
  Home,
  ArrowRight,
  LayoutGrid,
  Plane,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { getServiceDescription, getServiceShortTitle } from '../../features/services/service-display';
import { serviceCatalog } from '../../features/services/services.data';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { motion } from '../../lib/theme/motion';
import { accentHues, accentTint, elevation, iconSize, radius, spacing, textStyles, type AccentHue } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { FadeInView } from '../ui/FadeInView';
import { Section } from '../ui/Section';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Curated home tiles mapped to real catalog slugs (siam-ez.com offerings). */
const HOME_TILES: Array<{
  slug: string | null;
  icon: LucideIcon;
  accent: AccentHue;
  labelKey?: string;
}> = [
  { slug: 'visa-services', icon: Plane, accent: 'royal' },
  { slug: 'marriage-registration', icon: Heart, accent: 'pink' },
  { slug: 'driver-license', icon: Car, accent: 'orange' },
  { slug: 'translation-services', icon: FileText, accent: 'violet' },
  { slug: 'police-clearance', icon: ShieldCheck, accent: 'emerald' },
  { slug: 'vehicle-registration', icon: Wrench, accent: 'teal' },
  { slug: 'construction-handyman', icon: Home, accent: 'fuchsia' },
  { slug: null, icon: LayoutGrid, accent: 'blue', labelKey: 'home.moreServices' },
];

function ServiceTile({
  title,
  description,
  accent,
  Icon,
  delay,
  onPress,
}: {
  title: string;
  description: string;
  accent: AccentHue;
  Icon: LucideIcon;
  delay: number;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  const hue = accentHues[accent];
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <FadeInView delay={delay} distance={12} style={{ width: '48%', flexGrow: 1 }}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(motion.pressScale, { duration: motion.cardPress });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: motion.cardPress });
        }}
        style={[
          animatedStyle,
          {
            minHeight: 142,
            padding: spacing.small,
            borderRadius: radius.lg,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
          },
          isDark ? null : elevation.raised,
        ]}
      >
        <View
          style={{
            width: 44,
            height: 44,
            marginBottom: spacing.small - 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.md,
            backgroundColor: accentTint(accent),
          }}
        >
          <Icon size={iconSize.md} color={hue} strokeWidth={2.2} />
        </View>
        {/* The title wraps (Thai has no spaces to break on); only the description is clipped. */}
        <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>{title}</Text>
        <Text numberOfLines={2} style={{ ...textStyles.caption, marginTop: spacing.micro, color: colors.muted }}>
          {description}
        </Text>
        <View style={{ marginTop: 'auto', paddingTop: spacing.compact }}>
          <ArrowRight size={iconSize.sm} color={hue} strokeWidth={2.2} />
        </View>
      </AnimatedPressable>
    </FadeInView>
  );
}

type PopularServicesGridProps = {
  title: string;
  subtitle?: string;
};

export function PopularServicesGrid({ title, subtitle }: PopularServicesGridProps) {
  const router = useRouter();
  const language = useLanguageStore((s) => s.language);

  return (
    <Section title={title} subtitle={subtitle}>
      <View className="flex-row flex-wrap justify-between" style={{ gap: spacing.small }}>
        {HOME_TILES.map((tile, index) => {
          if (!tile.slug) {
            return (
              <ServiceTile
                key="more"
                title={t(tile.labelKey ?? 'home.moreServices')}
                description={t('home.moreServicesHint')}
                accent={tile.accent}
                Icon={tile.icon}
                delay={40 + index * motion.serviceCardStagger}
                onPress={() => router.push('/(tabs)/services')}
              />
            );
          }

          const service = serviceCatalog.find((item) => item.slug === tile.slug);
          if (!service) {
            return null;
          }

          const serviceTitle = getServiceShortTitle(service, language);
          return (
            <ServiceTile
              key={tile.slug}
              title={serviceTitle}
              description={getServiceDescription(service, language)}
              accent={tile.accent}
              Icon={tile.icon}
              delay={40 + index * motion.serviceCardStagger}
              onPress={() => {
                trackFunnel('booking_started', { slug: tile.slug!, source: 'home_service_grid' });
                router.push({ pathname: '/(tabs)/book', params: { serviceSlug: tile.slug! } });
              }}
            />
          );
        })}
      </View>
    </Section>
  );
}
