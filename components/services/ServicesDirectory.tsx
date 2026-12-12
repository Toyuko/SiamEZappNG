import { useRouter } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { getCategoryLabel } from '../../features/services/service-display';
import { SERVICE_CATEGORY_ORDER } from '../../features/services/services.types';
import type { ServiceCategoryId, ServiceItem } from '../../features/services/services.types';
import { t } from '../../lib/i18n/i18n';
import { radius, siam, spacing, textStyles } from '../../lib/theme/tokens';
import { EmptyState } from '../ui/empty-state';
import { useTheme } from '../../lib/theme/theme';
import { ServiceListCard } from './ServiceListCard';

type ServicesDirectoryProps = {
  services: ServiceItem[];
  /** When true, group into category sections. When a single category is filtered, keep a flat list. */
  groupByCategory?: boolean;
  title?: string;
  subtitle?: string;
  source?: string;
};

function CategorySectionHeader({ categoryId, count }: { categoryId: ServiceCategoryId; count: number }) {
  const { colors } = useTheme();

  return (
    <View className="flex-row items-center justify-between" style={{ marginBottom: 2 }}>
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        <View style={{ width: 3, height: 14, borderRadius: radius.full, backgroundColor: colors.primary }} />
        <Text accessibilityRole="header" style={{ ...textStyles.label, color: colors.foreground }}>
          {getCategoryLabel(categoryId)}
        </Text>
      </View>
      <Text style={{ ...textStyles.caption, color: colors.muted }}>
        {t('services.serviceCount', { count })}
      </Text>
    </View>
  );
}

/**
 * Full services directory — compact premium cards, optionally grouped by category.
 */
export function ServicesDirectory({
  services,
  groupByCategory = true,
  title,
  subtitle,
  source = 'services_directory',
}: ServicesDirectoryProps) {
  const { colors } = useTheme();
  const router = useRouter();

  if (services.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        label={t('services.emptyTitle')}
        description={t('services.emptyHint')}
        actionLabel={t('serviceDetail.contactUs')}
        onAction={() => router.push('/contact')}
      />
    );
  }

  const grouped = groupByCategory
    ? SERVICE_CATEGORY_ORDER.map((categoryId) => ({
        categoryId,
        items: services.filter((item) => item.category === categoryId),
      })).filter((group) => group.items.length > 0)
    : null;

  return (
    <View style={{ gap: spacing.stackMd }}>
      {title ? (
        <View style={{ gap: 2 }}>
          <View className="flex-row items-center gap-2">
            <View style={{ width: 4, height: 16, borderRadius: radius.full, backgroundColor: siam.yellow.DEFAULT }} />
            <Text accessibilityRole="header" style={{ ...textStyles.heading, color: colors.foreground }}>
              {title}
            </Text>
          </View>
          {subtitle ? (
            <Text style={{ ...textStyles.caption, color: colors.muted }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}

      {grouped ? (
        grouped.map((group) => (
          <View key={group.categoryId} style={{ gap: spacing.compact }}>
            <CategorySectionHeader categoryId={group.categoryId} count={group.items.length} />
            {group.items.map((service) => (
              <ServiceListCard key={service.slug} service={service} source={source} />
            ))}
          </View>
        ))
      ) : (
        <View style={{ gap: spacing.compact }}>
          {services.map((service) => (
            <ServiceListCard key={service.slug} service={service} source={source} />
          ))}
        </View>
      )}
    </View>
  );
}
