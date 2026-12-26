import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  getServiceDescription,
  getServiceTitle,
} from '../../features/services/service-display';
import { getServicePosterImageUrl } from '../../features/services/service-poster-images';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { motion } from '../../lib/theme/motion';
import { accentHues, elevation, iconSize, iconWell, radius, siam, spacing, surfaces, textStyles, touchTarget, type AccentHue } from '../../lib/theme/tokens';
import { EmptyState } from '../ui/empty-state';
import { SearchX } from 'lucide-react-native';
import { useTheme } from '../../lib/theme/theme';
import { Icon } from '../ui/Icon';
import { selectionHaptic } from '../../lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Per-service icon tile hue; services not listed use the brand blue. */
const SERVICE_HUES: Record<string, AccentHue> = {
  'marriage-registration': 'rose',
  'translation-services': 'violet',
  'basic-translation-fixed-price': 'violet',
  'driver-license': 'orange',
  'police-clearance': 'royal',
  'visa-services': 'sky',
  'construction-handyman': 'green',
  'real-estate-services': 'pink',
  'car-motorbike-finding-selling': 'teal',
  'vehicle-registration': 'violet',
  'transportation-services': 'cyan',
  'private-driver-service': 'indigo',
  'event-planning-venue-services': 'fuchsia',
  'teacher-support': 'blue',
};

type BookingServicePickerProps = {
  services: ServiceItem[];
  onSelect: (slug: string) => void;
};

function ServicePickCard({
  service,
  onSelect,
}: {
  service: ServiceItem;
  onSelect: (slug: string) => void;
}) {
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((s) => s.language);
  const title = getServiceTitle(service, language);
  const description = getServiceDescription(service, language);
  const hue = SERVICE_HUES[service.slug];
  const accent = hue ? accentHues[hue] : siam.blue.DEFAULT;
  const posterUrl = getServicePosterImageUrl(service.slug);
  const [posterFailed, setPosterFailed] = useState(false);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        trackFunnel('booking_started', { slug: service.slug, source: 'book_picker' });
        selectionHaptic();
        onSelect(service.slug);
      }}
      onPressIn={() => {
        scale.value = withTiming(motion.pressScale, { duration: motion.cardPress });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: motion.cardPress });
      }}
      style={[
        animatedStyle,
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.small,
          minHeight: 88,
          padding: spacing.small,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
        },
        isDark ? null : elevation.raised,
      ]}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent,
        }}
      >
        <Icon name={service.icon} size={iconSize.lg} color={surfaces.white} />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        {/* Title wraps (Thai); only the description is clipped. */}
        <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>
          {title}
        </Text>
        <Text numberOfLines={2} style={{ ...textStyles.caption, marginTop: spacing.micro, color: colors.muted }}>
          {description}
        </Text>
      </View>

      {!posterFailed ? (
        <Image
          source={{ uri: posterUrl }}
          style={{ width: 56, height: 56, borderRadius: radius.md, backgroundColor: isDark ? iconWell.dark : iconWell.light }}
          accessible={false}
          onError={() => setPosterFailed(true)}
        />
      ) : null}

      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark ? iconWell.dark : iconWell.light,
        }}
      >
        <Icon name="chevron-forward" size={iconSize.md} color={colors.link} />
      </View>
    </AnimatedPressable>
  );
}

/**
 * Step 1 — visually rich service selection with search.
 */
export function BookingServicePicker({ services, onSelect }: BookingServicePickerProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter((item) => {
      const hay = [
        item.slug,
        item.titleEn,
        item.titleTh,
        item.descriptionEn,
        item.descriptionTh,
        item.category,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, services]);

  return (
    <View style={{ gap: spacing.stackMd }}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
          <View style={{ width: 4, height: 20, borderRadius: radius.full, backgroundColor: siam.yellow.DEFAULT }} />
          <View className="min-w-0 flex-1">
            <Text accessibilityRole="header" style={{ ...textStyles.title, color: colors.foreground }}>
              {t('book.selectServiceTitle')}
            </Text>
            <Text style={{ ...textStyles.body, marginTop: 2, color: colors.muted }}>
              {t('book.chooseServiceHint')}
            </Text>
          </View>
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 48,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          paddingHorizontal: spacing.small,
          gap: spacing.compact,
        }}
      >
        <Icon name="search" size={iconSize.md} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('services.searchPlaceholder')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('services.searchPlaceholder')}
          style={{ ...textStyles.body, flex: 1, color: colors.foreground, paddingVertical: spacing.small - 2 }}
        />
      </View>

      <View style={{ gap: spacing.small - 2 }}>
        {filtered.map((service) => (
          <ServicePickCard key={service.slug} service={service} onSelect={onSelect} />
        ))}
        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            label={t('services.noResults')}
            actionLabel={t('book.notSureAsk')}
            onAction={() => router.push('/contact')}
          />
        ) : null}
      </View>

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('book.notSureAsk')}
        onPress={() => router.push('/contact')}
        style={({ pressed }) => ({
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: touchTarget,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        <Text style={{ ...textStyles.bodyStrong, color: colors.link }}>
          {t('book.notSureAsk')}
        </Text>
      </Pressable>
    </View>
  );
}
