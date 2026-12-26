import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { getServiceDescription, getServiceShortTitle } from '../../features/services/service-display';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { motion } from '../../lib/theme/motion';
import { accentHues, elevation, iconSize, radius, siam, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { Icon } from '../ui/Icon';
import { SERVICE_CATEGORY_HUE, SERVICE_ICON_SURFACE } from './service-icon-surface';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PopularServicesGridProps = {
  services: ServiceItem[];
  onViewAll?: () => void;
  title?: string;
  emptyMessage?: boolean;
};

function PopularServiceRow({ service }: { service: ServiceItem }) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const title = getServiceShortTitle(service, language);
  const description = getServiceDescription(service, language);
  const tint = SERVICE_ICON_SURFACE[service.category][isDark ? 'dark' : 'light'];
  const accent = accentHues[SERVICE_CATEGORY_HUE[service.category]];
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        trackFunnel('service_viewed', { slug: service.slug, source: 'popular_list' });
        router.push(`/services/${service.slug}`);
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
          minHeight: touchTarget + spacing.standard,
          paddingVertical: spacing.small,
          paddingHorizontal: spacing.small,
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
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tint,
        }}
      >
        <Icon name={service.icon} size={iconSize.md} color={accent} />
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: spacing.micro }}>
        <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>{title}</Text>
        <Text numberOfLines={2} style={{ ...textStyles.caption, color: colors.muted }}>
          {description}
        </Text>
      </View>

      <Icon name="arrow-forward" size={iconSize.md} color={colors.link} />
    </AnimatedPressable>
  );
}

/**
 * Popular Services list — yellow section mark, View All, and full-width service rows.
 */
export function PopularServicesGrid({
  services,
  onViewAll,
  title,
  emptyMessage = false,
}: PopularServicesGridProps) {
  const { colors } = useTheme();

  if (services.length === 0) {
    if (!emptyMessage) {
      return null;
    }
    return (
      <View style={{ alignItems: 'center', paddingVertical: spacing.section, gap: spacing.compact - 2 }}>
        <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>{t('services.emptyTitle')}</Text>
        <Text style={{ maxWidth: 280, textAlign: 'center', ...textStyles.body, color: colors.muted }}>
          {t('services.emptyHint')}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.stackMd }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.small }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.compact, minWidth: 0 }}>
          <View
            style={{
              width: 4,
              height: 16,
              borderRadius: radius.full,
              backgroundColor: siam.yellow.DEFAULT,
            }}
          />
          <Text style={{ ...textStyles.heading, fontWeight: '700', color: colors.foreground }}>
            {title ?? t('services.popularTitle')}
          </Text>
        </View>
        {onViewAll ? (
          <Pressable
            onPress={onViewAll}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('services.viewAll')}
            style={{ minHeight: touchTarget, justifyContent: 'center' }}
          >
            <Text style={{ ...textStyles.label, color: colors.link }}>{t('services.viewAll')}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ gap: spacing.stackMd }}>
        {services.map((service) => (
          <PopularServiceRow key={service.slug} service={service} />
        ))}
      </View>
    </View>
  );
}
