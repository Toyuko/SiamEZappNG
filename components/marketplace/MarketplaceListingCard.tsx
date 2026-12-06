import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ListingBadges } from './ListingBadges';
import { CachedImage } from '../ui/CachedImage';
import { Card } from '../ui/Card';
import { formatMoney } from '../../lib/format/money';
import { overlays, radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

export type MarketplaceListingCardProps = {
  heroImageUrl: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  previousPriceAmount?: number | null;
  priceCurrency?: string;
  statusLabel?: string;
  statusTone?: 'success' | 'warning' | 'danger' | 'muted';
  categoryLabel?: string;
  categoryIcon?: keyof typeof Ionicons.glyphMap;
  createdAt?: string;
  priceAmount?: number;
  isBoosted?: boolean;
  boostExpiresAt?: string | null;
  isVerified?: boolean;
  recyclingKey?: string;
  onPress: () => void;
};

function MarketplaceListingCardComponent({
  heroImageUrl,
  title,
  subtitle,
  priceLabel,
  previousPriceAmount,
  priceCurrency = 'THB',
  statusLabel,
  statusTone = 'success',
  categoryLabel,
  categoryIcon,
  createdAt,
  priceAmount,
  isBoosted,
  boostExpiresAt,
  isVerified,
  recyclingKey,
  onPress,
}: MarketplaceListingCardProps) {
  const { colors } = useTheme();

  const statusBg =
    statusTone === 'success'
      ? colors.success
      : statusTone === 'warning'
        ? colors.warning
        : statusTone === 'danger'
          ? colors.danger
          : overlays.imageScrim;
  const statusFg = statusTone === 'warning' ? overlays.onYellow : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => ({
        opacity: pressed ? 0.94 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <Card shadow="medium">
        <View style={{ position: 'relative' }}>
          <CachedImage
            source={{ uri: heroImageUrl }}
            style={{ height: 176, width: '100%', borderRadius: radius.lg }}
            recyclingKey={recyclingKey ?? heroImageUrl}
          />
          {statusLabel ? (
            <View
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 4,
                backgroundColor: statusBg,
              }}
            >
              <Text className="text-[11px] font-bold" style={{ color: statusFg }}>
                {statusLabel}
              </Text>
            </View>
          ) : null}
          {categoryLabel ? (
            <View
              style={{
                position: 'absolute',
                top: 10,
                left: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                borderRadius: 999,
                paddingHorizontal: 8,
                paddingVertical: 4,
                backgroundColor: overlays.imageScrim,
              }}
            >
              {categoryIcon ? <Ionicons name={categoryIcon} size={13} color="#ffffff" /> : null}
              <Text className="text-[10px] font-semibold" style={{ color: '#ffffff' }}>
                {categoryLabel}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="mt-3 flex-row items-end justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-base font-bold" numberOfLines={1} style={{ color: colors.foreground }}>
              {title}
            </Text>
            <Text className="mt-0.5 text-xs" numberOfLines={1} style={{ color: colors.muted }}>
              {subtitle}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            {previousPriceAmount != null && previousPriceAmount > 0 && priceAmount != null && previousPriceAmount > priceAmount ? (
              <Text
                className="text-[11px]"
                style={{ color: colors.muted, textDecorationLine: 'line-through' }}
              >
                {formatMoney(previousPriceAmount, priceCurrency)}
              </Text>
            ) : null}
            <Text className="text-lg font-extrabold" style={{ color: colors.primary }}>
              {priceLabel}
            </Text>
          </View>
        </View>

        {createdAt != null && priceAmount != null ? (
          <View style={{ marginTop: spacing.stackSm }}>
            <ListingBadges
              createdAt={createdAt}
              priceAmount={priceAmount}
              previousPriceAmount={previousPriceAmount}
              isBoosted={isBoosted}
              boostExpiresAt={boostExpiresAt}
              isVerified={isVerified}
            />
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

export const MarketplaceListingCard = memo(MarketplaceListingCardComponent);
