import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { CATEGORY_IMAGES } from '../../features/services/category-images';
import { getCategoryLabel } from '../../features/services/service-display';
import { getServicesByCategory } from '../../features/services/services.data';
import type { ServiceCategoryId } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { motion } from '../../lib/theme/motion';
import { useTheme } from '../../lib/theme/theme';
import { elevation, iconSize, onHero, radius, spacing, textStyles } from '../../lib/theme/tokens';
import { Icon } from '../ui/Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const DESCRIPTION_KEYS: Record<ServiceCategoryId, string> = {
  'driving-vehicle': 'services.categoryDescriptions.drivingVehicle',
  'immigration-legal': 'services.categoryDescriptions.immigrationLegal',
  'translation-documents': 'services.categoryDescriptions.translationDocuments',
  'home-property': 'services.categoryDescriptions.homeProperty',
  'transport-private-driver': 'services.categoryDescriptions.transportPrivateDriver',
  'events-lifestyle': 'services.categoryDescriptions.eventsLifestyle',
  'business-services': 'services.categoryDescriptions.businessServices',
};

type CategoryDiscoveryCardProps = {
  categoryId: ServiceCategoryId;
  width: number;
  onPress: (categoryId: ServiceCategoryId) => void;
};

/**
 * Premium image category tile for the dedicated Categories screen.
 */
export function CategoryDiscoveryCard({ categoryId, width, onPress }: CategoryDiscoveryCardProps) {
  const { colors, isDark } = useTheme();
  const label = getCategoryLabel(categoryId);
  const description = t(DESCRIPTION_KEYS[categoryId]);
  const serviceCount = getServicesByCategory(categoryId).length;
  const heroImage = CATEGORY_IMAGES[categoryId];
  const mediaHeight = Math.round(width * 0.68);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${t('services.serviceCount', { count: serviceCount })}`}
      onPress={() => onPress(categoryId)}
      onPressIn={() => {
        scale.value = withTiming(motion.pressScale, { duration: motion.cardPress });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: motion.cardPress });
      }}
      style={[
        animatedStyle,
        {
          width,
          borderRadius: radius.xl,
          backgroundColor: colors.card,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.border,
        },
        isDark ? null : elevation.raised,
      ]}
    >
      <View style={{ width, height: mediaHeight, overflow: 'hidden' }}>
        <Image
          source={heroImage}
          accessibilityIgnoresInvertColors
          style={{ width, height: mediaHeight }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={[...onHero.photoScrim]}
          locations={[0.32, 0.62, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
        />
        <View
          style={{
            position: 'absolute',
            left: spacing.small,
            right: spacing.small,
            bottom: spacing.small - 2,
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: spacing.compact,
          }}
        >
          <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', flex: 1, color: onHero.text }}>
            {label}
          </Text>
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: onHero.controlFill,
            }}
          >
            <Icon name="arrow-forward" size={iconSize.xs} color={colors.primary} />
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.small, paddingTop: spacing.small - 2, paddingBottom: spacing.small, gap: spacing.compact - 2 }}>
        <Text style={{ ...textStyles.caption, color: colors.muted }} numberOfLines={2}>
          {description}
        </Text>
        <Text style={{ ...textStyles.caption, fontWeight: '700', color: colors.primary }}>
          {t('services.serviceCount', { count: serviceCount })} →
        </Text>
      </View>
    </AnimatedPressable>
  );
}
