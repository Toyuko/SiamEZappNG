import { Text, View } from 'react-native';

import { CachedImage } from '../ui/CachedImage';
import { overlays, radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type ListingMediaHeroProps = {
  imageUrl: string;
  priceLabel: string;
  previousPriceLabel?: string | null;
  statusLabel?: string;
};

/** Full-bleed listing hero with price scrim — used on vehicle & property detail. */
export function ListingMediaHero({
  imageUrl,
  priceLabel,
  previousPriceLabel,
  statusLabel,
}: ListingMediaHeroProps) {
  const { colors } = useTheme();

  return (
    <View style={{ position: 'relative', borderRadius: radius.xl, overflow: 'hidden' }}>
      <CachedImage
        source={{ uri: imageUrl }}
        style={{ width: '100%', height: 240, backgroundColor: colors.border }}
        recyclingKey={imageUrl}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: spacing.cardPadding,
          paddingVertical: spacing.standard,
          backgroundColor: overlays.imageScrimStrong,
          gap: 2,
        }}
      >
        {previousPriceLabel ? (
          <Text
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 13,
              textDecorationLine: 'line-through',
            }}
          >
            {previousPriceLabel}
          </Text>
        ) : null}
        <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.3 }}>
          {priceLabel}
        </Text>
        {statusLabel ? (
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 2 }}>
            {statusLabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
