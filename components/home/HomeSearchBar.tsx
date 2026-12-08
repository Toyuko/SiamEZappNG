import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { elevation, iconSize, radius, spacing, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { ServiceSearchModal } from '../search/ServiceSearchModal';

/**
 * Prominent search entry on Home. Opens the offline fuzzy service search
 * (catalog is bundled — instant results, works without network).
 */
export function HomeSearchBar() {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={t('home.searchServices')}
        accessibilityHint={t('home.searchHint')}
        onPress={() => setOpen(true)}
        // No className here: NativeWind drops Pressable style functions when className is set.
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          gap: spacing.stackMd,
          paddingHorizontal: spacing.standard,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          opacity: pressed ? 0.9 : 1,
          ...(isDark ? null : elevation.raised),
        })}
      >
        <Search size={iconSize.md} color={colors.primary} strokeWidth={2.2} />
        <Text numberOfLines={1} style={{ ...textStyles.body, color: colors.muted, flex: 1 }}>
          {t('home.searchPlaceholder')}
        </Text>
      </Pressable>
      {open ? <ServiceSearchModal visible={open} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
