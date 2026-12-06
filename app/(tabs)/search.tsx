import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { fetchUnifiedSearch } from '../../features/search/unified-search.api';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

function openHref(router: ReturnType<typeof useRouter>, href?: string, id?: string) {
  if (!href && !id) return;
  const path = (href ?? '').replace(/^\/(en|th)/, '');
  if (path.startsWith('/sales/') || href?.includes('/sales/')) {
    router.push(`/sales/${path.split('/').pop() || id}`);
    return;
  }
  if (path.startsWith('/real-estate/')) {
    router.push(`/real-estate/${path.split('/').pop() || id}`);
    return;
  }
  if (path.startsWith('/services/') || path.startsWith('/book/')) {
    router.push(`/services/${path.split('/').pop() || id}`);
    return;
  }
  if (id) router.push(`/services/${id}`);
}

export default function UnifiedSearchScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((s) => s.language);
  const locale = language === 'th' ? 'th' : 'en';
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  const searchQuery = useQuery({
    queryKey: ['unified-search', submitted, locale],
    queryFn: () => fetchUnifiedSearch(submitted, locale),
    enabled: submitted.trim().length > 0,
  });

  const groups = searchQuery.data?.groups;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <PageHeader title={t('search.title')} subtitle={t('search.hint')} />

        <Card>
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder={t('search.placeholder')}
            onSubmitEditing={() => setSubmitted(query.trim())}
            returnKeyType="search"
          />
          <View className="mt-3">
            <Button label={t('search.openSearch')} gradient onPress={() => setSubmitted(query.trim())} />
          </View>
        </Card>

        {searchQuery.isFetching ? (
          <Text className="text-sm" style={{ color: colors.muted }}>
            {t('common.loading')}
          </Text>
        ) : null}

        {submitted && !searchQuery.isFetching && groups ? (
          <>
            {(
              [
                ['services', t('tabs.services')],
                ['vehicles', t('tabs.sales')],
                ['properties', t('tabs.realEstate')],
                ['lifeEvents', 'Life events'],
                ['goals', 'Goals'],
                ['bookings', t('tabs.book')],
                ['help', t('tabs.contact')],
              ] as const
            ).map(([key, label]) => {
              const items = (groups as Record<string, Array<{ id: string; title: string; href?: string }>>)[key];
              if (!items?.length) return null;
              return (
                <Section key={key} title={label}>
                  <Card>
                    <View>
                      {items.map((item, index) => (
                        <View key={`${key}-${item.id}`}>
                          <Pressable
                            onPress={() => openHref(router, item.href, item.id)}
                            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, paddingVertical: 12 })}
                          >
                            <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
                              {item.title}
                            </Text>
                          </Pressable>
                          {index < items.length - 1 ? (
                            <View style={{ height: 1, backgroundColor: colors.border }} />
                          ) : null}
                        </View>
                      ))}
                    </View>
                  </Card>
                </Section>
              );
            })}
          </>
        ) : null}

        {submitted && !searchQuery.isFetching && groups && Object.values(groups).every((g) => !g?.length) ? (
          <Card>
            <EmptyState label={t('sales.empty')} />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
