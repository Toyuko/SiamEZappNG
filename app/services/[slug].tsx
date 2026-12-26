import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { TrustStats } from '../../components/ui/TrustStats';
import { toBackendServiceSlug } from '../../features/bookings/in-app-booking';
import { serviceCatalog } from '../../features/services/services.data';
import { getServiceDescription, getServiceTitle } from '../../features/services/service-display';
import { SupportChatButton, supportContextFromServiceSlug } from '../../features/support';
import { trackFunnel } from '../../lib/analytics/funnel';
import { appConfig } from '../../lib/config';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { spacing, surfaces } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { Icon } from '../../components/ui/Icon';

export default function ServiceDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const service = serviceCatalog.find((item) => item.slug === slug);

  useEffect(() => {
    if (service) {
      trackFunnel('service_viewed', { slug: service.slug });
    }
  }, [service?.slug]);

  if (!service) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center p-6" style={{ backgroundColor: colors.background }}>
        <Card>
          <Text className="text-center text-lg font-bold" style={{ color: colors.foreground }}>
            {t('serviceDetail.notFound')}
          </Text>
          <View className="mt-4">
            <Button label={t('serviceDetail.backToServices')} onPress={() => router.replace('/(tabs)/services')} />
          </View>
        </Card>
      </SafeAreaView>
    );
  }

  const webBase = appConfig.webBaseUrl.replace(/\/+$/, '');

  const openContact = async () => {
    const url = `${webBase}/contact`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
      return;
    }
    await Linking.openURL(url);
  };

  const openWebsiteService = async () => {
    const canonicalSlug = toBackendServiceSlug(service.slug);
    const url = `${webBase}/en/services/${canonicalSlug}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
      return;
    }
    await Linking.openURL(url);
  };

  const bookService = () => {
    trackFunnel('booking_started', { slug: service.slug, source: 'service_detail' });
    router.push({ pathname: '/(tabs)/book', params: { service: service.title, serviceSlug: service.slug } });
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: spacing.sectionGap, paddingBottom: 110 + VOICE_FAB_SCROLL_EXTRA }}>
        <Card>
          <Button label={t('serviceDetail.backToServicesLower')} variant="secondary" size="md" fullWidth={false} onPress={() => router.back()} />
        </Card>

        <PageHeader
          title={getServiceTitle(service, language)}
          subtitle={getServiceDescription(service, language)}
          rightSlot={<Icon name={service.icon} size={32} color={surfaces.white} accessibilityIgnoresInvertColors />}
        />

        {/* No "100% success rate" here: permits, visas, exams and jobs are never guaranteed. */}
        {service.slug === 'teacher-support' ? null : <TrustStats />}

        <Section title={t('serviceDetail.overview')}>
          <Card>
            <Text className="text-sm leading-5" style={{ color: colors.muted }}>
              {service.fullDescription}
            </Text>
          </Card>

          {service.overviewHighlights?.map((highlight) => (
            <Card key={highlight.title}>
              <Text className="text-base font-bold" style={{ color: colors.foreground }}>
                {highlight.title}
              </Text>
              <Text className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                {highlight.description}
              </Text>
            </Card>
          ))}
        </Section>

        <Section title={t('serviceDetail.processSteps')}>
          <Card>
            {service.steps.map((item, idx) => (
              <Text key={item} className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                {idx + 1}. {item}
              </Text>
            ))}
          </Card>
        </Section>

        {service.requirements?.length ? (
          <Section title={t('serviceDetail.requirements')}>
            <Card>
              {service.requirements.map((item) => (
                <Text key={item} className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                  - {item}
                </Text>
              ))}
            </Card>
          </Section>
        ) : null}

        {service.requiredDocuments?.length ? (
          <Section title={t('serviceDetail.requiredDocuments')}>
            <Card>
              {service.requiredDocuments.map((item) => (
                <Text key={item} className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                  - {item}
                </Text>
              ))}
            </Card>
          </Section>
        ) : null}

        {service.pricingPackages?.length ? (
          <Section title={t('serviceDetail.packagesPricing')}>
            {service.pricingPackages.map((pkg) => (
              <Card key={pkg.name}>
                {pkg.isPopular ? (
                  <View className="mb-3">
                    <Badge label={t('serviceDetail.mostPopular')} />
                  </View>
                ) : null}
                <Text className="text-lg font-bold" style={{ color: colors.foreground }}>
                  {pkg.name}
                </Text>
                <Text className="mt-1 font-semibold" style={{ color: colors.link }}>
                  {pkg.price}
                </Text>
                <View className="mt-2">
                  {pkg.features.map((feature) => (
                    <Text key={feature} className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                      - {feature}
                    </Text>
                  ))}
                </View>
                <View className="mt-4">
                  <Button
                    label={t('cta.bookNow')}
                    variant="accent"
                    gradient
                    onPress={() => {
                      trackFunnel('booking_started', { slug: service.slug, source: 'service_detail_package' });
                      router.push({
                        pathname: '/(tabs)/book',
                        params: { service: service.title, serviceSlug: service.slug },
                      });
                    }}
                  />
                </View>
              </Card>
            ))}
          </Section>
        ) : null}

        {service.faqs?.length ? (
          <Section title={t('serviceDetail.faq')}>
            {service.faqs.map((faq) => (
              <Card key={faq.question}>
                <Text className="text-base font-bold" style={{ color: colors.foreground }}>
                  {faq.question}
                </Text>
                <Text className="mt-2 text-sm leading-5" style={{ color: colors.muted }}>
                  {faq.answer}
                </Text>
              </Card>
            ))}
          </Section>
        ) : null}

        {service.processingTime || service.rating || service.consultationNote ? (
          <Section title={t('serviceDetail.serviceDetails')}>
            <Card>
              {service.processingTime ? (
                <Text className="text-sm leading-5" style={{ color: colors.muted }}>
                  <Text className="font-bold" style={{ color: colors.foreground }}>
                    {t('serviceDetail.processingTime')}{' '}
                  </Text>
                  {service.processingTime}
                </Text>
              ) : null}
              {service.rating ? (
                <Text className="mt-3 text-sm leading-5" style={{ color: colors.muted }}>
                  <Text className="font-bold" style={{ color: colors.foreground }}>
                    {t('serviceDetail.customerRating')}{' '}
                  </Text>
                  {service.rating}
                </Text>
              ) : null}
              {service.consultationNote ? (
                <Text className="mt-3 text-sm leading-5" style={{ color: colors.muted }}>
                  <Text className="font-bold" style={{ color: colors.foreground }}>
                    {t('serviceDetail.consultation')}{' '}
                  </Text>
                  {service.consultationNote}
                </Text>
              ) : null}
            </Card>
          </Section>
        ) : null}

        {service.disclaimer ? (
          <Card>
            <Text className="text-xs leading-5" style={{ color: colors.muted }}>
              {service.disclaimer}
            </Text>
          </Card>
        ) : null}

        <SupportChatButton
          variant="secondary"
          label={t('support.askAboutService')}
          context={supportContextFromServiceSlug(service.slug, 'service')}
        />
        {service.slug === 'real-estate-services' ? (
          <Button
            label={t('realEstate.browseInventory')}
            variant="secondary"
            onPress={() => router.push('/real-estate')}
          />
        ) : null}
        {service.slug === 'car-motorbike-finding-selling' ? (
          <Button label={t('sales.title')} variant="secondary" onPress={() => router.push('/sales')} />
        ) : null}
        <Button label={t('serviceDetail.contactUs')} variant="secondary" onPress={() => void openContact()} />
        <Button label={t('serviceDetail.viewWebsite')} variant="secondary" onPress={() => void openWebsiteService()} />
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 16,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.card,
        }}
      >
        <Button label={t('cta.bookThisService')} variant="accent" gradient minHeight={56} onPress={bookService} />
      </View>
    </SafeAreaView>
  );
}
