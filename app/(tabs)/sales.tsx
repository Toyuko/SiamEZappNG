import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { MarketplaceListingCard } from '../../components/marketplace/MarketplaceListingCard';
import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { FadeInView } from '../../components/ui/FadeInView';
import { FilterChip } from '../../components/ui/FilterChip';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { createSavedSearch } from '../../features/marketplace/saved-searches.api';
import type { ListingStatus, SalesListing, VehicleCategory } from '../../features/sales/sales.types';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import {
  useCreateVehicleListing,
  useDeleteVehicleListing,
  useMyVehicleListings,
  useSalesListings,
  useUpdateVehicleListing,
} from '../../hooks/use-sales-listings';
import { formatMoney } from '../../lib/format/money';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

type FormState = {
  title: string;
  make: string;
  model: string;
  year: string;
  mileageKm: string;
  priceAmount: string;
  heroImageUrl: string;
  description: string;
  category: VehicleCategory;
  status: ListingStatus;
};

const defaultForm: FormState = {
  title: '',
  make: '',
  model: '',
  year: '',
  mileageKm: '',
  priceAmount: '',
  heroImageUrl: '',
  description: '',
  category: 'car',
  status: 'available',
};

function parseInteger(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function listingToForm(listing: SalesListing): FormState {
  return {
    title: listing.title,
    make: listing.make,
    model: listing.model,
    year: String(listing.year),
    mileageKm: String(listing.mileageKm),
    priceAmount: String(listing.priceAmount),
    heroImageUrl: listing.heroImageUrl,
    description: listing.description,
    category: listing.category,
    status: listing.status,
  };
}

export default function SalesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isAuthenticated = Boolean(accessToken) && !isGuest;
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [category, setCategory] = useState<'all' | VehicleCategory>('all');
  const [sort, setSort] = useState<'latest' | 'priceAsc' | 'priceDesc' | 'yearDesc' | 'yearAsc'>('latest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');

  const [formState, setFormState] = useState<FormState>(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      category,
      sort,
      minPrice: parseInteger(minPrice) || undefined,
      maxPrice: parseInteger(maxPrice) || undefined,
      minYear: parseInteger(minYear) || undefined,
      maxYear: parseInteger(maxYear) || undefined,
      pageSize: 48,
    }),
    [category, debouncedSearch, maxPrice, maxYear, minPrice, minYear, sort]
  );

  const listingsQuery = useSalesListings(filters);
  const myListingsQuery = useMyVehicleListings(isAuthenticated);
  const createListing = useCreateVehicleListing();
  const updateListing = useUpdateVehicleListing();
  const deleteListing = useDeleteVehicleListing();
  const saveSearch = useMutation({
    mutationFn: createSavedSearch,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['saved-searches'] });
      Alert.alert(t('marketplace.searchSavedTitle'), t('marketplace.searchSavedBody'));
    },
    onError: (e) =>
      Alert.alert(t('marketplace.searchSavedTitle'), e instanceof Error ? e.message : t('common.tryAgain')),
  });

  const listings = listingsQuery.data?.items ?? [];
  const myListings = myListingsQuery.data ?? [];
  const isEditing = editingId !== null;
  const loadingRemote = listingsQuery.isLoading;
  const loadError = listingsQuery.isError
    ? listingsQuery.error instanceof Error
      ? listingsQuery.error.message
      : 'Unable to sync website inventory.'
    : null;

  const statusTone = (status: ListingStatus): 'success' | 'warning' | 'danger' =>
    status === 'available' ? 'success' : status === 'reserved' ? 'warning' : 'danger';

  const resetForm = () => {
    setFormState(defaultForm);
    setEditingId(null);
  };

  const submitForm = () => {
    if (!user || !isAuthenticated) return;
    const payload = {
      title: formState.title.trim(),
      make: formState.make.trim(),
      model: formState.model.trim(),
      year: parseInteger(formState.year),
      mileageKm: parseInteger(formState.mileageKm),
      priceAmount: parseInteger(formState.priceAmount),
      category: formState.category,
      status: formState.status,
      heroImageUrl: formState.heroImageUrl.trim(),
      description: formState.description.trim(),
    };

    if (!payload.title || !payload.make || !payload.model || payload.priceAmount <= 0 || payload.year <= 0 || !payload.heroImageUrl) {
      return;
    }

    const onError = (e: unknown) =>
      Alert.alert('Could not save listing', e instanceof Error ? e.message : 'Try again');

    if (editingId) {
      updateListing.mutate(
        { id: editingId, input: payload },
        { onSuccess: () => resetForm(), onError }
      );
    } else {
      createListing.mutate(payload, { onSuccess: () => resetForm(), onError });
    }
  };

  const handleSaveSearch = () => {
    if (!isAuthenticated) {
      Alert.alert(t('marketplace.signInToSave'), t('marketplace.signInToSaveBody'));
      return;
    }
    const query: Record<string, string> = { sort };
    if (search.trim()) query.search = search.trim();
    if (category !== 'all') query.category = category;
    if (minPrice.trim()) query.minPrice = minPrice.trim();
    if (maxPrice.trim()) query.maxPrice = maxPrice.trim();
    if (minYear.trim()) query.minYear = minYear.trim();
    if (maxYear.trim()) query.maxYear = maxYear.trim();
    const nameParts = [
      category === 'all' ? 'Vehicles' : category === 'car' ? 'Cars' : 'Motorcycles',
      search.trim() || null,
    ].filter(Boolean);
    saveSearch.mutate({
      name: nameParts.join(' · ').slice(0, 80) || 'Vehicle search',
      listingType: 'vehicle',
      query,
    }, {
      onSuccess: () => Alert.alert(t('marketplace.searchSavedTitle'), t('marketplace.searchSavedBody')),
      onError: (e) =>
        Alert.alert(
          t('marketplace.enquiryFailedTitle'),
          e instanceof Error ? e.message : t('common.tryAgain'),
        ),
    });
  };

  const renderListing = useCallback(
    ({ item: listing }: { item: SalesListing }) => (
      <MarketplaceListingCard
        heroImageUrl={listing.heroImageUrl}
        title={`${listing.make} ${listing.model}`}
        subtitle={`${listing.year} · ${listing.mileageKm.toLocaleString()} km`}
        priceLabel={formatMoney(listing.priceAmount)}
        priceAmount={listing.priceAmount}
        previousPriceAmount={listing.previousPriceAmount}
        statusLabel={t(`sales.status.${listing.status}`)}
        statusTone={statusTone(listing.status)}
        categoryLabel={t(
          listing.category === 'motorcycle' ? 'sales.categoryMotorcycles' : 'sales.categoryCars'
        )}
        categoryIcon={listing.category === 'motorcycle' ? 'bicycle' : 'car-sport'}
        createdAt={listing.createdAt}
        isBoosted={listing.isBoosted}
        boostExpiresAt={listing.boostExpiresAt}
        isVerified={listing.isVerified}
        recyclingKey={listing.id}
        onPress={() => router.push(`/sales/${listing.id}`)}
      />
    ),
    [router],
  );

  const listHeader = (
    <View style={{ gap: spacing.sectionGap, marginBottom: spacing.sectionGap }}>
      <FadeInView delay={0} distance={22}>
        <PageHeader title={t('sales.title')} subtitle={t('sales.subtitle')} />
      </FadeInView>
      {loadingRemote ? (
        <Card compact>
          <Text className="text-sm" style={{ color: colors.muted }}>
            {t('sales.syncing')}
          </Text>
        </Card>
      ) : null}
      {loadError ? (
        <Card compact>
          <Text className="text-sm" style={{ color: colors.muted }}>
            {t('sales.syncFailed')}
          </Text>
        </Card>
      ) : null}

      <FadeInView delay={80}>
        <Card>
          <View className="gap-3">
            <Input placeholder={t('sales.searchPlaceholder')} value={search} onChangeText={setSearch} />
            <View className="flex-row flex-wrap gap-2">
              <FilterChip label={t('sales.categoryAll')} selected={category === 'all'} onPress={() => setCategory('all')} />
              <FilterChip label={t('sales.categoryCars')} selected={category === 'car'} onPress={() => setCategory('car')} />
              <FilterChip
                label={t('sales.categoryMotorcycles')}
                selected={category === 'motorcycle'}
                onPress={() => setCategory('motorcycle')}
              />
            </View>
            <View className="flex-row gap-2">
              <Input className="flex-1" placeholder={t('sales.minPrice')} value={minPrice} onChangeText={setMinPrice} keyboardType="numeric" />
              <Input className="flex-1" placeholder={t('sales.maxPrice')} value={maxPrice} onChangeText={setMaxPrice} keyboardType="numeric" />
            </View>
            <View className="flex-row gap-2">
              <Input className="flex-1" placeholder={t('sales.minYear')} value={minYear} onChangeText={setMinYear} keyboardType="numeric" />
              <Input className="flex-1" placeholder={t('sales.maxYear')} value={maxYear} onChangeText={setMaxYear} keyboardType="numeric" />
            </View>
            <View className="flex-row flex-wrap gap-2">
              {(['latest', 'priceAsc', 'priceDesc', 'yearDesc', 'yearAsc'] as const).map((option) => (
                <FilterChip
                  key={option}
                  label={t(`sales.sort.${option}`)}
                  selected={sort === option}
                  onPress={() => setSort(option)}
                  compact
                />
              ))}
            </View>
            <Button
              label={saveSearch.isPending ? t('marketplace.savingSearch') : t('marketplace.saveSearch')}
              variant="secondary"
              size="md"
              onPress={handleSaveSearch}
            />
          </View>
        </Card>
      </FadeInView>
    </View>
  );

  const listFooter = (
    <View style={{ gap: spacing.sectionGap, marginTop: spacing.sectionGap }}>
      <Section title={t('sales.manageTitle')} subtitle={t('sales.manageSubtitle')}>
        {isAuthenticated ? (
          <Card>
            <View className="gap-2">
              <Input label={t('sales.form.title')} value={formState.title} onChangeText={(value) => setFormState((prev) => ({ ...prev, title: value }))} />
              <View className="flex-row gap-2">
                <Input className="flex-1" label={t('sales.form.make')} value={formState.make} onChangeText={(value) => setFormState((prev) => ({ ...prev, make: value }))} />
                <Input className="flex-1" label={t('sales.form.model')} value={formState.model} onChangeText={(value) => setFormState((prev) => ({ ...prev, model: value }))} />
              </View>
              <View className="flex-row gap-2">
                <Input className="flex-1" label={t('sales.form.year')} value={formState.year} onChangeText={(value) => setFormState((prev) => ({ ...prev, year: value }))} keyboardType="numeric" />
                <Input className="flex-1" label={t('sales.form.mileageKm')} value={formState.mileageKm} onChangeText={(value) => setFormState((prev) => ({ ...prev, mileageKm: value }))} keyboardType="numeric" />
              </View>
              <Input label={t('sales.form.priceAmount')} value={formState.priceAmount} onChangeText={(value) => setFormState((prev) => ({ ...prev, priceAmount: value }))} keyboardType="numeric" />
              <Input label={t('sales.form.heroImageUrl')} value={formState.heroImageUrl} onChangeText={(value) => setFormState((prev) => ({ ...prev, heroImageUrl: value }))} />
              <Input label={t('sales.form.description')} value={formState.description} onChangeText={(value) => setFormState((prev) => ({ ...prev, description: value }))} multiline numberOfLines={3} />
              <View className="flex-row gap-2">
                <Button label={t('sales.form.categoryCar')} size="md" variant={formState.category === 'car' ? 'primary' : 'secondary'} onPress={() => setFormState((prev) => ({ ...prev, category: 'car' }))} />
                <Button label={t('sales.form.categoryMotorcycle')} size="md" variant={formState.category === 'motorcycle' ? 'primary' : 'secondary'} onPress={() => setFormState((prev) => ({ ...prev, category: 'motorcycle' }))} />
              </View>
              <View className="flex-row gap-2">
                <Button label={t('sales.status.available')} size="md" variant={formState.status === 'available' ? 'primary' : 'secondary'} onPress={() => setFormState((prev) => ({ ...prev, status: 'available' }))} />
                <Button label={t('sales.status.reserved')} size="md" variant={formState.status === 'reserved' ? 'primary' : 'secondary'} onPress={() => setFormState((prev) => ({ ...prev, status: 'reserved' }))} />
                <Button label={t('sales.status.sold')} size="md" variant={formState.status === 'sold' ? 'primary' : 'secondary'} onPress={() => setFormState((prev) => ({ ...prev, status: 'sold' }))} />
              </View>
              <View className="mt-2 flex-row gap-2">
                <Button
                  label={
                    createListing.isPending || updateListing.isPending
                      ? 'Saving…'
                      : isEditing
                        ? t('sales.form.saveChanges')
                        : t('sales.form.addListing')
                  }
                  gradient
                  onPress={submitForm}
                />
                {isEditing ? <Button label={t('sales.form.cancelEdit')} variant="secondary" onPress={resetForm} /> : null}
              </View>
            </View>
          </Card>
        ) : (
          <Card>
            <Text className="text-sm" style={{ color: colors.muted }}>
              {t('sales.loginRequired')}
            </Text>
          </Card>
        )}
      </Section>

      {isAuthenticated ? (
        <Section title={t('sales.myListings')}>
          {myListings.map((listing) => (
            <Card key={`my-${listing.id}`} compact>
              <View className="flex-row items-center justify-between">
                <View className="min-w-0 flex-1 pr-3">
                  <Text className="text-base font-semibold" numberOfLines={1} style={{ color: colors.foreground }}>
                    {listing.make} {listing.model}
                  </Text>
                  <Text className="text-xs" style={{ color: colors.muted }}>
                    {formatMoney(listing.priceAmount)}
                  </Text>
                </View>
                <View className="flex-row gap-2">
                  <Button
                    size="md"
                    label={t('sales.edit')}
                    variant="secondary"
                    onPress={() => {
                      setEditingId(listing.id);
                      setFormState(listingToForm(listing));
                    }}
                  />
                  <Button
                    size="md"
                    label={t('sales.delete')}
                    variant="secondary"
                    onPress={() =>
                      deleteListing.mutate(listing.id, {
                        onError: (e) =>
                          Alert.alert(
                            'Could not delete',
                            e instanceof Error ? e.message : 'Try again'
                          ),
                      })
                    }
                  />
                </View>
              </View>
            </Card>
          ))}
          {myListings.length === 0 ? (
            <Card compact>
              <EmptyState
                icon={<Ionicons name="pricetags-outline" size={26} color={colors.primary} />}
                label={t('sales.noOwnedListings')}
              />
            </Card>
          ) : null}
        </Section>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={renderListing}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          !loadingRemote ? (
            <Card>
              <EmptyState
                icon={<Ionicons name="car-sport-outline" size={26} color={colors.primary} />}
                label={t('sales.empty')}
              />
            </Card>
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.stackMd }} />}
        contentContainerStyle={{
          paddingHorizontal: spacing.screenPaddingX,
          paddingTop: spacing.stackMd,
          paddingBottom: 40 + VOICE_FAB_SCROLL_EXTRA,
        }}
      />
    </SafeAreaView>
  );
}
