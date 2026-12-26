import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { CATEGORY_IMAGES } from '../../features/services/category-images';
import { getCategoryLabel } from '../../features/services/service-display';
import { SERVICE_CATEGORIES, type ServiceCategoryId } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { onHero, radius, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

export function ExploreCategoriesRow() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const gap = 10;
  const tileWidth = Math.floor((Math.max(280, width - spacing.screenPaddingX * 2) - gap) / 2);
  const imageHeight = Math.round(tileWidth * 0.72);

  const openCategory = (categoryId: ServiceCategoryId) => {
    router.push({ pathname: '/all-services', params: { category: categoryId } });
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ ...textStyles.heading, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}>
          {t('home.explore.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.explore.seeAll')}
          hitSlop={8}
          onPress={() => router.push('/categories')}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text style={{ ...textStyles.label, color: colors.link }}>{t('home.explore.seeAll')}</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {SERVICE_CATEGORIES.slice(0, 6).map((category) => {
          const label = getCategoryLabel(category.id);
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => openCategory(category.id)}
              style={({ pressed }) => ({
                width: tileWidth,
                borderRadius: radius.lg,
                overflow: 'hidden',
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <View style={{ width: tileWidth, height: imageHeight }}>
                <Image
                  source={CATEGORY_IMAGES[category.id]}
                  style={{ width: tileWidth, height: imageHeight }}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={['transparent', onHero.orbDeep]}
                  style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 72 }}
                />
                <Text
                  numberOfLines={2}
                  style={{
                    position: 'absolute',
                    left: 10,
                    right: 10,
                    bottom: 10,
                    ...textStyles.label,
                    fontWeight: '700',
                    color: onHero.text,
                  }}
                >
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
