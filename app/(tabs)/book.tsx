import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTabBarHeight } from '../../components/voice/voice-fab-layout';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { BookingServicePicker } from '../../components/booking/BookingServicePicker';
import { BookingWizardHeader } from '../../components/booking/BookingWizardHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Section } from '../../components/ui/Section';
import { SelectField } from '../../components/ui/SelectField';
import { elevation, iconSize, iconWell, radius, siam } from '../../lib/theme/tokens';
import {
  getBookingFieldsForSlug,
  getServiceStartingPriceLine,
  toSelectOptions,
  type BookingReqFieldId,
} from '../../features/bookings/booking-fields';
import { BOOKING_DRAFT_PREFIX } from '../../features/bookings/booking-drafts';
import { toBackendServiceSlug } from '../../features/bookings/in-app-booking';
import { getServiceTitle } from '../../features/services/service-display';
import { getActiveServices, serviceCatalog } from '../../features/services/services.data';
import { useCreateBooking } from '../../hooks/use-create-booking';
import { useDocumentCapture } from '../../hooks/use-document-capture';
import { trackFunnel } from '../../lib/analytics/funnel';
import { buildGuestCheckoutUrl, canOpenGuestCheckout } from '../../lib/bookings/guest-checkout';
import { createSingleFlight } from '../../lib/single-flight';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';
import { Icon } from '../../components/ui/Icon';

const WHATSAPP_BOOKING_URL = 'https://wa.me/66643438768';

type WizardStep = 1 | 2 | 3;
type UploadedDoc = { id: string; name: string };

type BookingDraft = {
  step?: WizardStep;
  fullName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  req?: Partial<Record<BookingReqFieldId, string>>;
};

export default function BookScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((s) => s.language);
  const tabBarHeight = useTabBarHeight();
  const { service, serviceSlug } = useLocalSearchParams<{ service?: string; serviceSlug?: string }>();
  const isGuest = useAuthStore((s) => s.isGuest);
  const guestProfile = useAuthStore((s) => s.guestProfile);
  const user = useAuthStore((s) => s.user);
  const updateGuestProfile = useAuthStore((s) => s.updateGuestProfile);
  const accessToken = useAuthStore((s) => s.accessToken);
  const bookingMutation = useCreateBooking();
  const capture = useDocumentCapture({
    copyNamespace: 'book',
    canUpload: () => {
      if (!accessToken) {
        Alert.alert(t('book.signInToUpload'), t('book.signInToUploadHint'));
        return false;
      }
      return true;
    },
    onUploaded: (doc) => setUploadedDocuments((prev) => [...prev, { id: doc.id, name: doc.name }]),
  });

  const [step, setStep] = useState<WizardStep>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [req, setReq] = useState<Partial<Record<BookingReqFieldId, string>>>({});
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDoc[]>([]);
  const [bookingResult, setBookingResult] = useState<{
    caseId?: string;
    caseNumber?: string;
    isFixed?: boolean;
    payAtOffice?: boolean;
    guestCheckoutToken?: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const runSubmit = useRef(createSingleFlight()).current;
  const scrollRef = useRef<ScrollViewInstance>(null);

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
  const requirementFields = useMemo(
    () => (selectedService ? getBookingFieldsForSlug(selectedService.slug) : []),
    [selectedService],
  );
  const startingPriceLine = useMemo(
    () => (selectedService ? getServiceStartingPriceLine(selectedService, t) : ''),
    [selectedService],
  );
  useEffect(() => {
    if (selectedService) {
      trackFunnel('booking_started', { slug: selectedService.slug, source: 'book_tab' });
    }
  }, [selectedService?.slug]);

  /** Map wizard steps onto Service → Details → Confirm for the visual stepper. */
  const visualStep: 1 | 2 | 3 = !selectedService ? 1 : step === 1 || step === 2 ? 2 : 3;

  useEffect(() => {
    let cancelled = false;
    if (!selectedService) {
      setDraftReady(true);
      setStep(1);
      setSubmitted(false);
      return;
    }
    setDraftReady(false);
    void (async () => {
      const key = `${BOOKING_DRAFT_PREFIX}${selectedService.slug}`;
      const raw = await AsyncStorage.getItem(key);
      if (cancelled) {
        return;
      }
      setSubmitted(false);
      if (raw) {
        try {
          const d = JSON.parse(raw) as BookingDraft;
          const s = d.step ?? 1;
          setStep((s >= 1 && s <= 3 ? s : 1) as WizardStep);
          setFullName(d.fullName ?? '');
          setEmail(d.email ?? '');
          setPhone(d.phone ?? '');
          setNotes(d.notes ?? '');
          setReq(d.req ?? {});
        } catch {
          setStep(1);
          setFullName(isGuest ? guestProfile?.name ?? '' : user?.name ?? '');
          setEmail(isGuest ? guestProfile?.email ?? '' : user?.email ?? '');
          setPhone(isGuest ? guestProfile?.phone ?? '' : user?.phone ?? '');
          setNotes('');
          setReq({});
        }
      } else {
        setStep(1);
        setFullName(isGuest ? guestProfile?.name ?? '' : user?.name ?? '');
        setEmail(isGuest ? guestProfile?.email ?? '' : user?.email ?? '');
        setPhone(isGuest ? guestProfile?.phone ?? '' : user?.phone ?? '');
        setNotes('');
        setReq({});
        setUploadedDocuments([]);
      }
      setDraftReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedService?.slug]);

  useEffect(() => {
    if (!draftReady || !selectedService) {
      return;
    }
    setFullName((v) => v || (isGuest ? guestProfile?.name ?? '' : user?.name ?? '') || v);
    setEmail((v) => v || (isGuest ? guestProfile?.email ?? '' : user?.email ?? '') || v);
    setPhone((v) => v || (isGuest ? guestProfile?.phone ?? '' : user?.phone ?? '') || v);
  }, [draftReady, selectedService, isGuest, guestProfile?.name, guestProfile?.email, guestProfile?.phone, user?.name, user?.email, user?.phone]);

  useEffect(() => {
    if (!draftReady || submitted || !selectedService) {
      return;
    }
    const key = `${BOOKING_DRAFT_PREFIX}${selectedService.slug}`;
    const payload: BookingDraft = { step, fullName, email, phone, notes, req };
    void AsyncStorage.setItem(key, JSON.stringify(payload));
  }, [draftReady, submitted, selectedService?.slug, step, fullName, email, phone, notes, req]);

  const setReqField = (id: BookingReqFieldId, value: string) => {
    setReq((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const validateStep1 = () => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) {
      nextErrors.fullName = t('book.requiredFullName');
    }
    if (!email.trim()) {
      nextErrors.email = t('book.requiredEmail');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t('book.invalidEmail');
    }
    if (!phone.trim()) {
      nextErrors.phone = t('book.requiredPhone');
    } else if (phone.replace(/\D/g, '').length < 8) {
      nextErrors.phone = t('book.invalidPhone');
    }
    setErrors(nextErrors);
    const ok = Object.keys(nextErrors).length === 0;
    if (!ok) {
      AccessibilityInfo.announceForAccessibility(Object.values(nextErrors)[0]);
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    }
    return ok;
  };

  const validateStep2 = () => {
    const nextErrors: Record<string, string> = {};
    for (const field of requirementFields) {
      const val = req[field.id];
      if (!val?.trim()) {
        nextErrors[field.id] = t('book.requiredSelection');
      }
    }
    setErrors(nextErrors);
    const ok = Object.keys(nextErrors).length === 0;
    if (!ok) {
      AccessibilityInfo.announceForAccessibility(Object.values(nextErrors)[0]);
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    }
    return ok;
  };

  const goNext = () => {
    if (step === 1) {
      if (!validateStep1()) {
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!validateStep2()) {
        return;
      }
      setStep(3);
    }
  };

  const goBack = () => {
    if (step > 1) {
      setStep((step - 1) as WizardStep);
      setErrors({});
    }
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
        return true;
      }
      if (submitted) {
        router.replace('/(tabs)/home');
        return true;
      }
      if (step > 1) {
        setStep((step - 1) as WizardStep);
        setErrors({});
        return true;
      }
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      router.replace('/(tabs)/home');
      return true;
    });
    return () => sub.remove();
  }, [router, step, submitted]);

  const openWhatsApp = async () => {
    const canOpen = await Linking.canOpenURL(WHATSAPP_BOOKING_URL);
    if (!canOpen) {
      Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
      return;
    }
    await Linking.openURL(WHATSAPP_BOOKING_URL);
  };

  const openGuestCheckout = async () => {
    const caseId = bookingResult?.caseId;
    const token = bookingResult?.guestCheckoutToken;
    if (
      !canOpenGuestCheckout({
        caseId,
        guestCheckoutToken: token,
        isFixed: bookingResult?.isFixed,
        payAtOffice: bookingResult?.payAtOffice,
      })
    ) {
      Alert.alert(t('book.paymentUnavailableTitle'), t('book.paymentUnavailableBody'));
      return;
    }
    try {
      // SFSafariViewController on iOS — dismiss returns to the booking confirmation screen.
      await WebBrowser.openBrowserAsync(
        buildGuestCheckoutUrl({
          caseId: caseId!,
          guestCheckoutToken: token,
        }),
        {
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
          controlsColor: colors.primary,
        },
      );
    } catch {
      Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
    }
  };

  const submitBooking = async () => {
    if (bookingMutation.isPending || submitted || !selectedService) {
      return;
    }
    if (!validateStep1() || !validateStep2()) {
      return;
    }
    await runSubmit(async () => {
      const formData: Record<string, unknown> = {
        documentType: req.documentType ?? '',
        notes: notes.trim() || undefined,
        targetLanguage: req.targetLanguage,
        visaType: req.visaType,
        visaStatus: req.visaStatus,
        nationality: req.nationality,
        maritalStatus: req.maritalStatus,
        licenseType: req.licenseType,
        licenseStatus: req.licenseStatus,
        clearancePurpose: req.clearancePurpose,
        destinationCountry: req.destination,
        requestType: req.requestType,
        propertyType: req.propertyType,
        requirements: requirementFields.map((f) => t(f.labelKey)),
      };
      const payload = {
        serviceId: toBackendServiceSlug(selectedService.slug),
        guestName: fullName,
        guestEmail: email,
        guestPhone: phone,
        formData,
        documentIds: uploadedDocuments.map((doc) => doc.id),
      };
      const storageKey = `${BOOKING_DRAFT_PREFIX}${selectedService.slug}`;

      try {
        const result = await bookingMutation.mutateAsync(payload);
        setBookingResult({
          caseId: typeof result?.caseId === 'string' ? result.caseId : undefined,
          caseNumber: typeof result?.caseNumber === 'string' ? result.caseNumber : undefined,
          isFixed: result?.isFixed === true,
          payAtOffice: result?.payAtOffice === true,
          guestCheckoutToken:
            typeof result?.guestCheckoutToken === 'string' ? result.guestCheckoutToken : undefined,
        });
        if (isGuest) {
          updateGuestProfile({ name: fullName, email, phone });
        }
        await AsyncStorage.removeItem(storageKey);
        setSubmitted(true);
        trackFunnel('booking_submitted', { slug: selectedService.slug });
        trackFunnel('booking_confirmed', { slug: selectedService.slug });
      } catch (error) {
        Alert.alert(t('book.bookingFailed'), error instanceof Error ? error.message : t('book.retryMessage'));
        throw error;
      }
    });
  };

  const renderTrustRow = () => (
    <View className="mt-3 flex-row flex-wrap" style={{ gap: 8 }}>
      {[t('book.trustClients'), t('book.trustSuccess'), t('book.trustSupport')].map((label) => (
        <View
          key={label}
          className="rounded-full px-3 py-1.5"
          style={{ backgroundColor: `${colors.border}55` }}
        >
          <Text className="text-xs font-medium" style={{ color: colors.text }}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderHelpFooter = () => (
    <View className="items-center gap-2 pb-2">
      <Text className="text-sm" style={{ color: colors.mutedText }}>
        {t('book.needHelp')}
      </Text>
      <View className="flex-row flex-wrap justify-center" style={{ gap: spacing.stackMd }}>
        <Pressable onPress={() => void openWhatsApp()} accessibilityRole="link">
          <Text className="text-sm font-semibold underline" style={{ color: colors.primary }}>
            {t('book.chatWhatsApp')}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push('/contact')} accessibilityRole="link">
          <Text className="text-sm font-semibold underline" style={{ color: colors.primary }}>
            {t('book.contactTeam')}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const renderServicePicker = () => (
    <BookingServicePicker
      services={activeServices}
      onSelect={(slug) => router.setParams({ serviceSlug: slug })}
    />
  );

  const clearSelectedService = () => {
    router.setParams({ serviceSlug: '', service: '' });
  };

  const renderStepContent = () => {
    if (!selectedService) {
      return renderServicePicker();
    }

    if (submitted) {
      const payAtOffice = bookingResult?.payAtOffice === true;
      const isFixed = bookingResult?.isFixed === true;
      const canPay = canOpenGuestCheckout({
        caseId: bookingResult?.caseId,
        guestCheckoutToken: bookingResult?.guestCheckoutToken,
        isFixed,
        payAtOffice,
      });
      const successSubtitle = payAtOffice
        ? t('book.bookingSubmittedPayAtOffice')
        : canPay
          ? t('book.bookingSubmittedPayNow')
          : isFixed && !isGuest
            ? t('book.bookingSubmittedSignInToPay')
            : t('book.bookingSubmittedSubtitle');

      return (
        <Card className="py-6" shadow="medium">
          <View
            style={{
              alignSelf: 'center',
              width: 64,
              height: 64,
              borderRadius: 32,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${colors.success}22`,
              marginBottom: 12,
            }}
          >
            <Icon name="checkmark" size={32} color={colors.success} />
          </View>
          <Text className="text-center text-xl font-bold" style={{ color: colors.foreground }}>
            {t('book.bookingSubmitted')}
          </Text>
          <Text className="mt-2 text-center leading-6" style={{ color: colors.muted }}>
            {successSubtitle}
          </Text>
          {bookingResult?.caseNumber ? (
            <View
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: radius.lg,
                backgroundColor: isDark ? iconWell.dark : iconWell.light,
                alignItems: 'center',
              }}
            >
              <Text className="text-xs font-semibold uppercase" style={{ color: colors.muted }}>
                {t('book.caseNumber')}
              </Text>
              <Text className="mt-1 text-lg font-bold" style={{ color: colors.foreground }}>
                {bookingResult.caseNumber}
              </Text>
            </View>
          ) : null}
          {canPay ? (
            <Text className="mt-3 text-center text-sm leading-5" style={{ color: colors.mutedText }}>
              {t('book.paymentNotConfirmedYet')}
            </Text>
          ) : null}
          <View className="mt-5 gap-3">
            {canPay ? (
              <Button label={t('book.payNow')} variant="accent" gradient onPress={() => void openGuestCheckout()} />
            ) : null}
            {isGuest && !canPay ? (
              <Button label={t('book.createAccount')} onPress={() => router.push('/(auth)/signup')} />
            ) : null}
            <Button
              label={t('book.trackCase')}
              variant={canPay || isGuest ? 'secondary' : 'primary'}
              onPress={() => {
                if (isGuest) {
                  router.push('/(auth)/login');
                } else if (bookingResult?.caseId) {
                  router.push(`/cases/${encodeURIComponent(bookingResult.caseId)}`);
                } else {
                  router.push('/(tabs)/cases');
                }
              }}
            />
            <Button label={t('book.chatWhatsApp')} variant="secondary" onPress={() => void openWhatsApp()} />
            <Button label={t('tabs.home')} variant="secondary" onPress={() => router.replace('/(tabs)/home')} />
            {isGuest && canPay ? (
              <Pressable
                onPress={() => router.push('/(auth)/signup')}
                accessibilityRole="link"
                className="items-center py-2"
              >
                <Text className="text-sm font-semibold underline" style={{ color: colors.primary }}>
                  {t('book.createAccount')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Card>
      );
    }

    if (step === 1) {
      return (
        <Section title={t('book.clientDetails')}>
          <Card shadow="medium">
            <View className="flex-row items-start gap-2.5">
              <View style={{ width: 4, height: 44, borderRadius: radius.full, backgroundColor: siam.yellow.DEFAULT }} />
              <View className="min-w-0 flex-1">
                <Text className="text-xs font-semibold uppercase tracking-wide" style={{ color: colors.mutedText }}>
                  {t('book.service')}
                </Text>
                <Text className="mt-1 text-lg font-bold" style={{ color: colors.foreground }}>
                  {getServiceTitle(selectedService, language)}
                </Text>
                <Text className="mt-2 text-base font-semibold" style={{ color: colors.primary }}>
                  {startingPriceLine}
                </Text>
                <Text className="mt-1 text-xs" style={{ color: colors.mutedText }}>
                  {t('book.quoteNote')}
                </Text>
              </View>
            </View>
            {renderTrustRow()}
            <View className="mt-4">
              <Button label={t('book.changeService')} variant="secondary" onPress={clearSelectedService} />
            </View>
          </Card>
          <Input
            label={t('auth.fullName')}
            placeholder={t('auth.fullName')}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            value={fullName}
            onChangeText={(v) => {
              setFullName(v);
              setErrors((e) => ({ ...e, fullName: '' }));
            }}
            error={errors.fullName}
          />
          <Input
            label={t('auth.email')}
            placeholder={t('auth.email')}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              setErrors((e) => ({ ...e, email: '' }));
            }}
            error={errors.email}
          />
          <Input
            label={t('auth.phone')}
            placeholder={t('auth.phone')}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              setErrors((e) => ({ ...e, phone: '' }));
            }}
            error={errors.phone}
          />
        </Section>
      );
    }

    if (step === 2) {
      return (
        <Section title={t('book.serviceRequirements')}>
          <Card>
            <Text className="text-sm font-semibold" style={{ color: colors.foreground }}>
              {startingPriceLine}
            </Text>
            <Text className="mt-1 text-xs" style={{ color: colors.mutedText }}>
              {t('book.quoteNote')}
            </Text>
          </Card>
          {requirementFields.map((field) => (
            <SelectField
              key={field.id}
              label={t(field.labelKey)}
              placeholder={t(field.labelKey)}
              value={req[field.id] ?? ''}
              onChange={(v) => setReqField(field.id, v)}
              options={toSelectOptions(field.optionKeys, t)}
              error={errors[field.id]}
            />
          ))}
          <Input
            placeholder={t('book.optionalNote')}
            multiline
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
            className="min-h-[88px]"
          />

          <Card>
            <View className="flex-row items-center gap-2">
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDark ? iconWell.dark : iconWell.light,
                }}
              >
                <Icon name="document-text-outline" size={iconSize.md} color={colors.primary} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-semibold" style={{ color: colors.foreground }}>
                  {t('book.documents')}
                </Text>
                <Text className="mt-0.5 text-sm leading-5" style={{ color: colors.mutedText }}>
                  {t('book.uploadLaterHint')}
                </Text>
              </View>
            </View>
            <Text className="mt-3 text-xs" style={{ color: colors.mutedText }}>
              {t('book.uploadFromFilesOrCamera')}
            </Text>
            <View className="mt-3 flex-row gap-2">
              <View className="flex-1">
                <Button
                  label={t('book.uploadFile')}
                  minHeight={52}
                  onPress={() => void capture.pickFile()}
                  disabled={capture.isUploading}
                />
              </View>
              <View className="flex-1">
                <Button
                  label={t('book.camera')}
                  variant="secondary"
                  minHeight={52}
                  onPress={() => void capture.takePhoto()}
                  disabled={capture.isUploading}
                />
              </View>
            </View>
            {capture.isUploading ? (
              <View
                accessibilityRole="progressbar"
                className="mt-3 flex-row items-center"
                style={{ gap: 10, padding: 10, borderRadius: radius.md, backgroundColor: isDark ? iconWell.dark : iconWell.light }}
              >
                <ActivityIndicator color={colors.primary} />
                <Text numberOfLines={1} className="flex-1 text-sm" style={{ color: colors.foreground }}>
                  {t('documents.uploading', { name: capture.uploadingName ?? '' })}
                </Text>
              </View>
            ) : null}
            {uploadedDocuments.length > 0 ? (
              <View className="mt-3 gap-2">
                {uploadedDocuments.map((doc) => (
                  <View
                    key={doc.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingVertical: 8,
                      paddingHorizontal: 10,
                      borderRadius: radius.md,
                      backgroundColor: isDark ? iconWell.dark : iconWell.light,
                    }}
                  >
                    <Icon name="checkmark-circle" size={18} color={colors.success} />
                    <Text className="flex-1 text-sm" style={{ color: colors.foreground }}>
                      {doc.name}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        </Section>
      );
    }

    return (
      <Section title={t('book.reviewConfirm')}>
        <Card shadow="medium">
          <Text className="text-sm" style={{ color: colors.mutedText }}>
            {t('book.service')}
          </Text>
          <Text className="text-lg font-bold" style={{ color: colors.foreground }}>
            {getServiceTitle(selectedService, language)}
          </Text>
          <Text className="mt-2 text-base font-semibold" style={{ color: colors.primary }}>
            {startingPriceLine}
          </Text>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />

          <Text className="text-sm" style={{ color: colors.mutedText }}>
            {t('book.client')}
          </Text>
          <Text className="mt-1 font-semibold" style={{ color: colors.foreground }}>
            {fullName}
          </Text>
          <Text style={{ color: colors.muted }}>{email}</Text>
          <Text style={{ color: colors.muted }}>{phone}</Text>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />

          <Text className="text-sm" style={{ color: colors.mutedText }}>
            {t('book.requirements')}
          </Text>
          {requirementFields.map((field) => (
            <Text key={field.id} className="mt-1" style={{ color: colors.foreground }}>
              {t(field.labelKey)}: {req[field.id] ?? '—'}
            </Text>
          ))}
          {notes.trim() ? (
            <Text className="mt-2" style={{ color: colors.foreground }}>
              {t('book.notes')}: {notes}
            </Text>
          ) : null}
          <Text className="mt-3 text-sm" style={{ color: colors.mutedText }}>
            {t('book.documentsCount', { count: uploadedDocuments.length })}
          </Text>
        </Card>
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label={t('book.editContact')} variant="secondary" onPress={() => setStep(1)} />
          </View>
          <View className="flex-1">
            <Button label={t('book.editRequirements')} variant="secondary" onPress={() => setStep(2)} />
          </View>
        </View>
      </Section>
    );
  };

  const primaryLabel =
    step === 1
      ? t('book.continueToDetails')
      : step === 2
        ? t('book.reviewBooking')
        : t('book.confirmBooking');

  const showWizardActions = draftReady && !submitted && Boolean(selectedService);

  const headerSubtitle = submitted
    ? t('book.confirmation')
    : selectedService
      ? getServiceTitle(selectedService, language)
      : t('book.selectServiceSubtitle');

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <BookingWizardHeader
        step={submitted ? 3 : visualStep}
        title={submitted ? t('book.confirmation') : t('book.title')}
        subtitle={headerSubtitle}
        showStepper={!submitted}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? tabBarHeight : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.medium,
            paddingTop: spacing.standard,
            gap: 16,
            paddingBottom: showWizardActions ? 96 : 28,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          {draftReady && selectedService && !submitted ? (
            <View
              accessibilityRole="text"
              className="flex-row items-start"
              style={{
                gap: 10,
                padding: 12,
                borderRadius: radius.md,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Icon name="information-circle-outline" size={18} color={colors.primary} />
              <Text className="flex-1 text-sm leading-5" style={{ color: colors.muted }}>
                {t(`book.help.step${step}`)}
              </Text>
            </View>
          ) : null}
          {draftReady ? (
            <View>{renderStepContent()}</View>
          ) : (
            <Text className="px-1 text-sm" style={{ color: colors.mutedText }}>
              {t('common.loading')}
            </Text>
          )}

          {draftReady ? renderHelpFooter() : null}
        </ScrollView>

        {showWizardActions ? (
          <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.card }}>
            <View
              style={{
                paddingHorizontal: spacing.medium,
                paddingTop: 12,
                paddingBottom: 10,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                backgroundColor: colors.card,
                ...elevation.floating,
              }}
            >
              <View className="flex-row gap-2">
                <View style={{ flex: step === 1 ? 0.42 : 0.38 }}>
                  <Button
                    label={t('common.back')}
                    variant="secondary"
                    onPress={step === 1 ? clearSelectedService : goBack}
                    disabled={step === 1 && !selectedService}
                  />
                </View>
                <View className="flex-1">
                  {step < 3 ? (
                    <Button
                      label={`${primaryLabel} →`}
                      variant="accent"
                      gradient
                      minHeight={54}
                      onPress={() => {
                        trackFunnel('booking_step_completed', { step, slug: selectedService?.slug });
                        goNext();
                      }}
                    />
                  ) : (
                    <Button
                      label={
                        bookingMutation.isPending ? t('book.submitting') : t('book.confirmBooking')
                      }
                      variant="accent"
                      gradient
                      minHeight={54}
                      onPress={() => void submitBooking()}
                      disabled={bookingMutation.isPending}
                    />
                  )}
                </View>
              </View>
            </View>
          </SafeAreaView>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
