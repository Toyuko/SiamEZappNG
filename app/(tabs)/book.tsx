import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BookingServicePicker } from '../../components/booking/BookingServicePicker';
import { BookingWizardHeader } from '../../components/booking/BookingWizardHeader';
import { DriverLicenseBookingWizard } from '../../features/bookings/driver-license/DriverLicenseBookingWizard';
import { GenericBookingWizard } from '../../features/bookings/GenericBookingWizard';
import { getServiceTitle } from '../../features/services/service-display';
import { getActiveServices, serviceCatalog } from '../../features/services/services.data';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

/**
 * Book tab entry.
 * - No service selected → searchable picker (Step: Service)
 * - driver-license → website-aligned 4-stage wizard
 * - other services → shared 4-stage GenericBookingWizard
 */
export default function BookScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((s) => s.language);
  const { service, serviceSlug } = useLocalSearchParams<{ service?: string; serviceSlug?: string }>();

  const selectedService = useMemo(() => {
    if (serviceSlug) {
      const bySlug = serviceCatalog.find((item) => item.slug === serviceSlug);
      if (bySlug) {
        return bySlug;
      }
    }
    if (service) {
      return (
        serviceCatalog.find((item) => item.title.toLowerCase() === service.toLowerCase()) ??
        serviceCatalog.find((item) => item.titleEn.toLowerCase() === service.toLowerCase()) ??
        null
      );
    }
    return null;
  }, [service, serviceSlug]);

  const activeServices = useMemo(() => getActiveServices(), []);

  const clearSelectedService = () => {
    router.setParams({ serviceSlug: '', service: '' });
  };

  if (!selectedService) {
    return (
      <View className="flex-1" style={{ backgroundColor: colors.background }}>
        <BookingWizardHeader
          step={1}
          title={t('book.title')}
          subtitle={t('book.selectServiceSubtitle')}
          showStepper
        />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.medium,
            paddingTop: spacing.standard,
            paddingBottom: 28,
            gap: 16,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <BookingServicePicker
            services={activeServices}
            onSelect={(slug) => router.setParams({ serviceSlug: slug })}
          />
        </ScrollView>
      </View>
    );
  }

  if (selectedService.slug === 'driver-license') {
    return (
      <DriverLicenseBookingWizard
        serviceTitle={getServiceTitle(selectedService, language)}
        onChangeService={clearSelectedService}
      />
    );
  }

  return (
    <GenericBookingWizard selectedService={selectedService} onChangeService={clearSelectedService} />
  );
}
