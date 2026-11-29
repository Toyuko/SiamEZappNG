import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import { CATEGORY_IMAGES } from '../../features/services/category-images';
import { getCategoryLabel } from '../../features/services/service-display';
import { SERVICE_CATEGORIES, type ServiceCategoryId } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { radius } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

export function ExploreCategoriesRow() {
  const router = useRouter();
  const { colors } = useTheme();

  const openCategory = (categoryId: ServiceCategoryId) => {
    router.push({ pathname: '/all-services', params: { category: categoryId } });
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.foreground }}>{t('home.explore.title')}</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/categories')}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>{t('home.explore.seeAll')}</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {SERVICE_CATEGORIES.map((category) => {
          const label = getCategoryLabel(category.id);
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => openCategory(category.id)}
              style={({ pressed }) => ({
                width: 148,
                height: 96,
                borderRadius: radius.md,
                overflow: 'hidden',
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Image source={CATEGORY_IMAGES[category.id]} style={{ width: 148, height: 96 }} resizeMode="cover" />
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  backgroundColor: 'rgba(6, 43, 120, 0.72)',
                }}
              >
                <Text numberOfLines={2} style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
