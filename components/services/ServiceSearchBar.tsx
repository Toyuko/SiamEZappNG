import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { getCategoryLabel, getServiceDescription, getServiceTitle } from '../../features/services/service-display';
import { fuzzySearchServicesWithScores } from '../../features/services/service-search';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { iconSize, iconWell, radius, shadows, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { ServiceSearchModal } from '../search/ServiceSearchModal';
import { SERVICE_ICON_SURFACE } from './service-icon-surface';
import { Icon } from '../ui/Icon';

type ServiceSearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Overrides the field fill. Use this instead of a parent opacity, which blocks typing on Android. */
  backgroundColor?: string;
};

export function ServiceSearchBar({ value, onChangeText, placeholder, backgroundColor }: ServiceSearchBarProps) {
  const { colors } = useTheme();
  const [modalOpen, setModalOpen] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);

  useFocusEffect(
    useCallback(() => {
      return () => {
        inputRef.current?.blur();
        Keyboard.dismiss();
      };
    }, []),
  );

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 54,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: backgroundColor ?? colors.card,
          paddingHorizontal: 14,
          gap: 8,
          ...shadows.cardLight,
        }}
      >
        <Icon name="search" size={20} color={colors.muted} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder ?? t('services.searchPlaceholder')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('search.openSearch')}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={{
            ...textStyles.body,
            flex: 1,
            color: colors.foreground,
            paddingVertical: spacing.small - 2,
          }}
        />
        <Pressable
          onPress={() => setModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('search.voiceSearch')}
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Icon name="mic-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>
      <ServiceSearchModal visible={modalOpen} onClose={() => setModalOpen(false)} initialQuery={value} />
    </>
  );
}

type ServiceSearchResultsProps = {
  query: string;
};

export function ServiceSearchResults({ query }: ServiceSearchResultsProps) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const trimmed = query.trim();
  const results = useMemo(
    () => (trimmed.length > 0 ? fuzzySearchServicesWithScores(trimmed, 8).map((hit) => hit.item) : []),
    [trimmed],
  );

  if (trimmed.length === 0) {
    return null;
  }

  const openResult = (slug: string) => {
    Keyboard.dismiss();
    router.push(`/services/${slug}`);
  };

  return (
    <View
      pointerEvents="auto"
      style={[
        {
          maxHeight: 360,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          overflow: 'hidden',
          zIndex: 30,
        },
        isDark ? shadows.cardDarkMedium : shadows.cardMedium,
      ]}
    >
      <Text style={{ ...textStyles.label, paddingHorizontal: spacing.cardPaddingCompact, paddingTop: spacing.small, paddingBottom: spacing.micro, color: colors.muted }}>
        {results.length === 0 ? t('search.emptyTitle') : t('search.resultCount', { count: results.length })}
      </Text>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: spacing.compact, gap: spacing.micro }}>
        {results.length === 0 ? (
          <Text style={{ ...textStyles.body, paddingHorizontal: spacing.compact, paddingBottom: spacing.small, color: colors.muted }}>
            {t('search.emptyHint')}
          </Text>
        ) : (
          results.map((item) => {
            const title = getServiceTitle(item, language);
            const description = getServiceDescription(item, language);
            const tint = SERVICE_ICON_SURFACE[item.category][isDark ? 'dark' : 'light'];
            return (
              <Pressable
                key={item.slug}
                onPress={() => openResult(item.slug)}
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${t('services.viewDetails')}`}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.9 : 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.small - 2,
                  minHeight: touchTarget,
                  paddingHorizontal: spacing.compact,
                  paddingVertical: spacing.compact,
                  borderRadius: radius.md,
                  backgroundColor: pressed ? (isDark ? iconWell.dark : iconWell.light) : 'transparent',
                })}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: radius.sm - 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: tint,
                  }}
                >
                  <Icon name={item.icon} size={iconSize.md} color={colors.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ ...textStyles.bodyStrong, color: colors.foreground }}>
                    {title}
                  </Text>
                  <Text style={{ ...textStyles.caption, marginTop: 1, color: colors.muted }} numberOfLines={1}>
                    {description}
                  </Text>
                  <Text style={{ ...textStyles.caption, fontWeight: '600', marginTop: 2, color: colors.primary }} numberOfLines={1}>
                    {getCategoryLabel(item.category)}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={iconSize.sm} color={colors.muted} />
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
