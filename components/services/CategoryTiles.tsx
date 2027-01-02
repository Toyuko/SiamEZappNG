import { useMemo } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

import { getServicesByCategory } from '../../features/services/services.data';
import { SERVICE_CATEGORIES } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { elevation, iconSize, radius, spacing, surfaces, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import type { CategoryFilterId } from './CategoryChips';
import { Icon, type IconName } from '../ui/Icon';
import { selectionHaptic } from '../../lib/haptics';

type CategoryTilesProps = {
  activeCategory: CategoryFilterId;
  onSelect: (category: CategoryFilterId) => void;
};

const CATEGORY_ICONS: Partial<Record<CategoryFilterId, IconName>> = {
  all: 'apps-outline',
  'immigration-legal': 'airplane-outline',
  'driving-vehicle': 'car-outline',
  'translation-documents': 'document-text-outline',
  'home-property': 'home-outline',
  'transport-private-driver': 'bus-outline',
  'business-services': 'business-outline',
  'events-lifestyle': 'sparkles-outline',
};

const SHORT_LABEL_KEYS: Partial<Record<CategoryFilterId, string>> = {
  all: 'services.allCategory',
  'immigration-legal': 'services.categoryShort.immigration',
  'driving-vehicle': 'services.categoryShort.driving',
  'translation-documents': 'services.categoryShort.translation',
  'home-property': 'services.categoryShort.property',
  'transport-private-driver': 'services.categoryShort.transport',
  'business-services': 'services.categoryShort.business',
  'events-lifestyle': 'services.categoryShort.events',
};

const PREFERRED_ORDER: CategoryFilterId[] = [
  'all',
  'immigration-legal',
  'driving-vehicle',
  'translation-documents',
  'home-property',
  'transport-private-driver',
  'business-services',
  'events-lifestyle',
];

/**
 * Compact horizontal category chips below the featured carousel.
 */
export function CategoryTiles({ activeCategory, onSelect }: CategoryTilesProps) {
  const { colors, isDark } = useTheme();

  const options = useMemo(() => {
    const next: { id: CategoryFilterId; labelKey: string }[] = [];
    for (const id of PREFERRED_ORDER) {
      if (id === 'all') {
        next.push({ id: 'all', labelKey: SHORT_LABEL_KEYS.all ?? 'services.allCategory' });
        continue;
      }
      const config = SERVICE_CATEGORIES.find((item) => item.id === id);
      if (!config) continue;
      if (getServicesByCategory(id).length === 0) continue;
      next.push({ id, labelKey: SHORT_LABEL_KEYS[id] ?? config.labelKey });
    }
    return next;
  }, []);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.stackSm, paddingRight: spacing.stackSm }}
    >
      {options.map((item) => {
        const selected = activeCategory === item.id;
        const icon = CATEGORY_ICONS[item.id] ?? 'ellipse-outline';
        return (
          <Pressable
            key={item.id}
            onPress={() => {
              selectionHaptic();
              onSelect(item.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={t(item.labelKey)}
            accessibilityState={{ selected }}
            style={({ pressed }) => ({
              opacity: pressed ? 0.88 : 1,
              minHeight: touchTarget,
              paddingHorizontal: spacing.cardPaddingCompact,
              borderRadius: radius.full,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.compact - 2,
              backgroundColor: selected ? colors.primary : colors.card,
              borderColor: selected ? colors.primary : colors.border,
              borderWidth: 1,
              ...(isDark || !selected ? null : elevation.raised),
            })}
          >
            <Icon name={icon} size={iconSize.sm} color={selected ? surfaces.white : colors.primary} />
            <Text
              maxFontSizeMultiplier={1.4}
              style={{ ...textStyles.label, color: selected ? surfaces.white : colors.foreground }}
            >
              {t(item.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
