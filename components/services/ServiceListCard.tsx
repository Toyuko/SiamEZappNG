import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  getServiceDescription,
  getServiceTitle,
} from '../../features/services/service-display';
import type { ServiceItem } from '../../features/services/services.types';
import { trackFunnel } from '../../lib/analytics/funnel';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { motion } from '../../lib/theme/motion';
import { accentHues, elevation, iconSize, radius, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { SERVICE_CATEGORY_HUE, SERVICE_ICON_SURFACE } from './service-icon-surface';
import { Icon } from '../ui/Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ServiceListCardProps = {
  service: ServiceItem;
  source?: string;
};

/**
 * Compact premium service row — icon aligned with title, short description, chevron.
 */
export function ServiceListCard({ service, source = 'services_directory' }: ServiceListCardProps) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const title = getServiceTitle(service, language);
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
        trackFunnel('service_viewed', { slug: service.slug, source });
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
          gap: spacing.small - 2,
          minHeight: touchTarget + spacing.compact,
          paddingVertical: spacing.compact,
          paddingHorizontal: spacing.small - 2,
          borderRadius: radius.md,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        },
        isDark ? null : elevation.raised,
      ]}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radius.sm - 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tint,
        }}
      >
        <Icon name={service.icon} size={iconSize.md} color={accent} accessibilityIgnoresInvertColors />
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        {/* Title wraps (Thai); only the description is clipped. */}
        <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>
          {title}
        </Text>
        <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
          {description}
        </Text>
      </View>

      <Icon name="chevron-forward" size={iconSize.sm} color={colors.muted} style={{ marginLeft: spacing.micro }} />
    </AnimatedPressable>
  );
}
