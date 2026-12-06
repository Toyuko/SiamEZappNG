import { useEffect, useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingEnquiryForm } from '../../components/marketplace/ListingEnquiryForm';
import { ListingBadges } from '../../components/marketplace/ListingBadges';
import { ListingMediaHero } from '../../components/marketplace/ListingMediaHero';
import { RelatedListingsSection } from '../../components/marketplace/RelatedListingsSection';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/empty-state';
import { LoadingState } from '../../components/ui/loading-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import {
  useCompareListing,
  useMarketplaceEngagement,
  useRecordListingView,
  useSaveListing,
} from '../../hooks/use-marketplace-engagement';
import { usePropertyListing } from '../../hooks/use-real-estate-listings';
import { formatMoney } from '../../lib/format/money';
import { t } from '../../lib/i18n/i18n';
import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

const CONTACT_LINE_URL = 'https://line.me/R/ti/p/@siamez';
const CONTACT_WHATSAPP_URL = 'https://wa.me/66643438768';
const CONTACT_PHONE_URL = 'tel:+66643438768';
const CONTACT_EMAIL_URL = 'mailto:inquiries@siam-ez.com';

async function openExternalLink(url: string) {
  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) {
    Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
    return;
  }
  await Linking.openURL(url);
}

function SpecTile({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        minWidth: '46%',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.cardPaddingCompact,
        backgroundColor: colors.card,
      }}
    >
      <Text className="text-xs uppercase tracking-wide" style={{ color: colors.muted }}>
        {label}
      </Text>
      <Text className="mt-1 text-base font-semibold" style={{ color: colors.foreground }}>
        {value}
      </Text>
    </View>
  );
}

export default function RealEstateDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isAuthenticated = Boolean(accessToken) && !isGuest;
  const listingId = typeof id === 'string' ? id : '';
  const listingQuery = usePropertyListing(listingId || undefined);
  const listing = listingQuery.data ?? null;
  const location = listing
    ? [listing.neighborhood, listing.district, listing.province].filter(Boolean).join(', ')
    : '';
  const engagement = useMarketplaceEngagement(isAuthenticated);
  const saveListing = useSaveListing();
  const compareListing = useCompareListing();
  const recordView = useRecordListingView();

  const saved = useMemo(
    () =>
      (engagement.data?.saved ?? []).some(
        (item) => item.listingType === 'property' && item.listingId === listingId,
      ),
    [engagement.data?.saved, listingId],
  );
  const inCompare = useMemo(
    () =>
      (engagement.data?.compare ?? []).some(
        (item) => item.listingType === 'property' && item.listingId === listingId,
      ),
    [engagement.data?.compare, listingId],
  );

  useEffect(() => {
    if (!isAuthenticated || !listingId) return;
    recordView.mutate({ listingType: 'property', listingId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, listingId]);

  if (listingQuery.isLoading) {
    return <LoadingState label={t('sales.loadingListing')} />;
  }

  const priceLabel = listing
    ? listing.priceAmount <= 0
      ? t('realEstate.priceContactSeller')
      : `${formatMoney(listing.priceAmount, listing.priceCurrency)}${
          listing.listingType === 'rent' ? ` ${t('realEstate.perMonth')}` : ''
        }`
    : '';

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.screenPaddingX,
          paddingTop: spacing.stackMd,
          paddingBottom: 40,
          gap: spacing.sectionGap,
        }}
      >
        <PageHeader
          title={listing?.title ?? t('realEstate.title')}
          subtitle={location || undefined}
          onBack={() => router.back()}
          backLabel={t('realEstate.backToInventory')}
        />

        {!listing ? (
          <Card>
            <EmptyState label={t('realEstate.notFound')} />
          </Card>
        ) : (
          <>
            <ListingMediaHero
              imageUrl={listing.heroImageUrl}
              priceLabel={priceLabel}
              previousPriceLabel={
                listing.previousPriceAmount != null &&
                listing.priceAmount > 0 &&
                listing.previousPriceAmount > listing.priceAmount
                  ? formatMoney(listing.previousPriceAmount, listing.priceCurrency)
                  : null
              }
              statusLabel={t(
                `realEstate.status.${listing.status === 'pending_boost' ? 'available' : listing.status}`,
              )}
            />

            <Card>
              <ListingBadges
                createdAt={listing.createdAt}
                priceAmount={listing.priceAmount}
                previousPriceAmount={listing.previousPriceAmount}
                isBoosted={listing.isBoosted}
                boostExpiresAt={listing.boostExpiresAt}
                isVerified={listing.isVerified}
              />
              {listing.description ? (
                <Text className="mt-3 text-sm leading-6" style={{ color: colors.muted }}>
                  {listing.description}
                </Text>
              ) : null}
            </Card>

            <Section title={t('sales.specs')}>
              <View className="flex-row flex-wrap gap-2">
                <SpecTile
                  label={t('realEstate.listingType.label')}
                  value={t(`realEstate.listingType.${listing.listingType}`)}
                />
                <SpecTile
                  label={t('realEstate.propertyType.label')}
                  value={t(`realEstate.propertyType.${listing.propertyType}`)}
                />
                <SpecTile
                  label={t('realEstate.bedsLabel')}
                  value={
                    listing.bedrooms == null
                      ? t('realEstate.bedsNa')
                      : listing.bedrooms === 0
                        ? t('realEstate.studio')
                        : t('realEstate.bedsShort', { count: listing.bedrooms })
                  }
                />
                <SpecTile
                  label={t('realEstate.bathsLabel')}
                  value={
                    listing.bathrooms == null
                      ? t('realEstate.bathsNa')
                      : t('realEstate.bathsShort', { count: listing.bathrooms })
                  }
                />
                <SpecTile label={t('realEstate.areaLabel')} value={`${listing.areaSqm} m²`} />
                {listing.landAreaSqm != null ? (
                  <SpecTile label={t('realEstate.landAreaLabel')} value={`${listing.landAreaSqm} m²`} />
                ) : null}
                {listing.floor != null ? (
                  <SpecTile label={t('realEstate.floorLabel')} value={String(listing.floor)} />
                ) : null}
                {listing.yearBuilt != null ? (
                  <SpecTile label={t('realEstate.yearBuiltLabel')} value={String(listing.yearBuilt)} />
                ) : null}
                <SpecTile
                  label={t('realEstate.furnishedLabel')}
                  value={t(`realEstate.furnished.${listing.furnished}`)}
                />
                <SpecTile
                  label={t('realEstate.sellerKind.label')}
                  value={t(
                    `realEstate.sellerKind.${listing.sellerKind === 'dealer' ? 'dealerBadge' : 'privateBadge'}`,
                  )}
                />
              </View>
            </Section>

            {isAuthenticated ? (
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Button
                    label={saved ? t('marketplace.saved') : t('marketplace.save')}
                    variant={saved ? 'secondary' : 'primary'}
                    size="md"
                    onPress={() =>
                      saveListing.mutate({
                        listingType: 'property',
                        listingId,
                        saved: !saved,
                      })
                    }
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label={inCompare ? t('marketplace.inCompare') : t('marketplace.compare')}
                    variant="secondary"
                    size="md"
                    onPress={() =>
                      compareListing.mutate({
                        listingType: 'property',
                        listingId,
                        inCompare: !inCompare,
                      })
                    }
                  />
                </View>
              </View>
            ) : null}

            <Card>
              <ListingEnquiryForm
                listingType="property"
                listingId={listingId}
                defaultName={user?.name ?? ''}
                defaultEmail={user?.email ?? ''}
              />
              <View className="mt-3">
                <Button
                  label={t('sales.startInspection')}
                  variant="secondary"
                  size="md"
                  onPress={() => router.push('/(tabs)/workflows')}
                />
              </View>
            </Card>

            <Section title={t('realEstate.contactSeller')}>
              <View className="gap-2">
                <Button
                  label={t('realEstate.contactWhatsApp')}
                  variant="secondary"
                  size="md"
                  onPress={() => void openExternalLink(CONTACT_WHATSAPP_URL)}
                />
                <Button
                  label={t('realEstate.contactLine')}
                  variant="secondary"
                  size="md"
                  onPress={() => void openExternalLink(CONTACT_LINE_URL)}
                />
                <Button
                  label={t('realEstate.contactCall')}
                  variant="secondary"
                  size="md"
                  onPress={() => void openExternalLink(CONTACT_PHONE_URL)}
                />
                <Button
                  label={t('realEstate.contactEmail')}
                  variant="secondary"
                  size="md"
                  onPress={() => void openExternalLink(CONTACT_EMAIL_URL)}
                />
              </View>
            </Section>
          </>
        )}

        {listingId ? <RelatedListingsSection listingType="property" listingId={listingId} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
