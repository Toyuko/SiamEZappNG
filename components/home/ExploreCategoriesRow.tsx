import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { CATEGORY_IMAGES } from '../../features/services/category-images';
import { getCategoryLabel } from '../../features/services/service-display';
import { SERVICE_CATEGORIES, type ServiceCategoryId } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/** A short set for Home. The rest stay on the Categories screen. */
const HOME_CATEGORIES = SERVICE_CATEGORIES.slice(0, 4);

export function ExploreCategoriesRow() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const contentWidth = Math.max(280, width - spacing.screenPaddingX * 2);
  const tileWidth = Math.floor((contentWidth - 10) / 2);
  const imageHeight = Math.round(tileWidth * 0.62);

  const openCategory = (categoryId: ServiceCategoryId) => {
    router.push({ pathname: '/all-services', params: { category: categoryId } });
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}>
          {t('home.explore.title')}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/categories')}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>{t('home.explore.seeAll')}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {HOME_CATEGORIES.map((category) => {
          const label = getCategoryLabel(category.id);
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => openCategory(category.id)}
              style={({ pressed }) => ({
                width: tileWidth,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <View style={{ width: tileWidth, height: imageHeight, borderRadius: radius.md, overflow: 'hidden' }}>
                <Image
                  source={CATEGORY_IMAGES[category.id]}
                  style={{ width: tileWidth, height: imageHeight }}
                  resizeMode="cover"
                />
              </View>
              <Text
                numberOfLines={2}
                style={{ marginTop: 8, fontSize: 14, lineHeight: 18, fontWeight: '600', color: colors.foreground }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
