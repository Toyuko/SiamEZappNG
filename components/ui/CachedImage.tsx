import { Image, type ImageProps } from 'expo-image';
import { StyleSheet, type StyleProp, type ImageStyle } from 'react-native';

type CachedImageProps = Omit<ImageProps, 'style'> & {
  style?: StyleProp<ImageStyle>;
  /** Stable key so FlashList/FlatList can recycle image views cleanly. */
  recyclingKey?: string;
};

/**
 * Shared remote-image primitive: memory+disk cache, recycling-friendly.
 * Prefer this over react-native Image for network URIs.
 */
export function CachedImage({
  style,
  contentFit = 'cover',
  cachePolicy = 'memory-disk',
  transition = 180,
  recyclingKey,
  ...rest
}: CachedImageProps) {
  return (
    <Image
      {...rest}
      style={style}
      contentFit={contentFit}
      cachePolicy={cachePolicy}
      transition={transition}
      recyclingKey={recyclingKey}
    />
  );
}

export const cachedImageStyles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
});
