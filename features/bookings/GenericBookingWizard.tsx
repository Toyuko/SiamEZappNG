import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

import { BookingProgress } from '../../components/booking/BookingProgress';
import { StickyBookingBar } from '../../components/booking/StickyBookingBar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { SelectField } from '../../components/ui/SelectField';
import { isAllowedDocumentUpload } from '../documents/document-upload-rules';
import { getServiceTitle } from '../services/service-display';
import type { ServiceItem } from '../services/services.types';
import { useCreateBooking } from '../../hooks/use-create-booking';
import { useUploadDocument } from '../../hooks/use-upload-document';
import { trackFunnel } from '../../lib/analytics/funnel';
import { buildGuestCheckoutUrl, canOpenGuestCheckout } from '../../lib/bookings/guest-checkout';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { createSingleFlight } from '../../lib/single-flight';
import { radius, siam, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';
import { BOOKING_DRAFT_PREFIX } from './booking-drafts';
import {
  getBookingFieldsForSlug,
  getServiceStartingPriceLine,
  toSelectOptions,
  type BookingReqFieldId,
} from './booking-fields';
import { toBackendServiceSlug } from './in-app-booking';

const WHATSAPP_BOOKING_URL = 'https://wa.me/66643438768';

type StageId = 'service' | 'quote' | 'details' | 'confirm';
type UploadedDoc = { id: string; name: string };

type BookingDraft = {
  stage?: StageId;
  fullName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  quoteAccepted?: boolean;
  req?: Partial<Record<BookingReqFieldId, string>>;
};

type Props = {
  selectedService: ServiceItem;
  onChangeService: () => void;
};

const STAGE_DEFS: Array<{ id: StageId; labelKey: string }> = [
  { id: 'service', labelKey: 'book.steps.service' },
  { id: 'quote', labelKey: 'book.steps.quote' },
  { id: 'details', labelKey: 'book.steps.details' },
  { id: 'confirm', labelKey: 'book.steps.confirm' },
];

export function GenericBookingWizard({ selectedService, onChangeService }: Props) {
  const router = useRouter();
  const { colors } = useTheme();
  const language = useLanguageStore((s) => s.language);
  const tabBarHeight = useBottomTabBarHeight();
  const { isGuest, guestProfile, user, updateGuestProfile, accessToken } = useAuthStore();
  const bookingMutation = useCreateBooking();
  const uploadMutation = useUploadDocument();

  const [stage, setStage] = useState<StageId>('service');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [quoteAccepted, setQuoteAccepted] = useState(false);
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
  const transition = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef<ScrollView>(null);

  const requirementFields = useMemo(
    () => getBookingFieldsForSlug(selectedService.slug),
    [selectedService.slug],
  );
  const startingPriceLine = useMemo(
    () => getServiceStartingPriceLine(selectedService, t),
    [selectedService],
  );
  const serviceTitle = getServiceTitle(selectedService, language);
  const stages = useMemo(
    () => STAGE_DEFS.map((s) => ({ id: s.id, label: t(s.labelKey) })),
    [language],
  );
  const stageIndex = STAGE_DEFS.findIndex((s) => s.id === stage);

  useEffect(() => {
    trackFunnel('booking_started', { slug: selectedService.slug, source: 'generic_wizard' });
  }, [selectedService.slug]);

  useEffect(() => {
    let cancelled = false;
    setDraftReady(false);
    void (async () => {
      const key = `${BOOKING_DRAFT_PREFIX}${selectedService.slug}`;
      const raw = await AsyncStorage.getItem(key);
      if (cancelled) return;
      setSubmitted(false);
      setBookingResult(null);
      const seedName = isGuest ? guestProfile?.name ?? '' : user?.name ?? '';
      const seedEmail = isGuest ? guestProfile?.email ?? '' : user?.email ?? '';
      const seedPhone = isGuest ? guestProfile?.phone ?? '' : user?.phone ?? '';
      if (raw) {
        try {
          const d = JSON.parse(raw) as BookingDraft;
          const nextStage = STAGE_DEFS.some((s) => s.id === d.stage) ? (d.stage as StageId) : 'service';
          setStage(nextStage);
          setFullName(d.fullName ?? seedName);
          setEmail(d.email ?? seedEmail);
          setPhone(d.phone ?? seedPhone);
          setNotes(d.notes ?? '');
          setQuoteAccepted(Boolean(d.quoteAccepted));
          setReq(d.req ?? {});
        } catch {
          setStage('service');
          setFullName(seedName);
          setEmail(seedEmail);
          setPhone(seedPhone);
          setNotes('');
          setQuoteAccepted(false);
          setReq({});
        }
      } else {
        setStage('service');
        setFullName(seedName);
        setEmail(seedEmail);
        setPhone(seedPhone);
        setNotes('');
        setQuoteAccepted(false);
        setReq({});
        setUploadedDocuments([]);
      }
      setDraftReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedService.slug]);

  useEffect(() => {
    if (!draftReady || submitted) return;
    const key = `${BOOKING_DRAFT_PREFIX}${selectedService.slug}`;
    const payload: BookingDraft = {
      stage,
      fullName,
      email,
      phone,
      notes,
      quoteAccepted,
      req,
    };
    void AsyncStorage.setItem(key, JSON.stringify(payload));
  }, [draftReady, submitted, selectedService.slug, stage, fullName, email, phone, notes, quoteAccepted, req]);

  useEffect(() => {
    transition.setValue(0);
    Animated.timing(transition, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
  }, [stage, transition]);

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
      if (stage !== 'service') {
        goBack();
        return true;
      }
      onChangeService();
      return true;
    });
    return () => sub.remove();
  }, [router, stage, submitted, onChangeService]);

  const setReqField = (id: BookingReqFieldId, value: string) => {
    setReq((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const validateService = () => {
    const nextErrors: Record<string, string> = {};
    for (const field of requirementFields) {
      if (!req[field.id]?.trim()) {
        nextErrors[field.id] = t('book.requiredSelection');
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateDetails = () => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = t('book.requiredFullName');
    if (!email.trim()) nextErrors.email = t('book.requiredEmail');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t('book.invalidEmail');
    }
    if (!phone.trim()) nextErrors.phone = t('book.requiredPhone');
    else if (phone.replace(/\D/g, '').length < 8) {
      nextErrors.phone = t('book.invalidPhone');
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (stage === 'service') {
      if (!validateService()) return;
      setQuoteAccepted(false);
      setStage('quote');
      trackFunnel('booking_step_completed', { step: 'service', slug: selectedService.slug });
      return;
    }
    if (stage === 'quote') {
      if (!quoteAccepted) {
        setErrors({ quote: t('book.acceptQuoteFirst') });
        return;
      }
      setStage('details');
      trackFunnel('booking_step_completed', { step: 'quote', slug: selectedService.slug });
      return;
    }
    if (stage === 'details') {
      if (!validateDetails()) return;
      setStage('confirm');
      trackFunnel('booking_step_completed', { step: 'details', slug: selectedService.slug });
    }
  };

  const goBack = () => {
    setErrors({});
    if (stage === 'quote') setStage('service');
    else if (stage === 'details') setStage('quote');
    else if (stage === 'confirm') setStage('details');
  };

  const acceptQuote = () => {
    setQuoteAccepted(true);
    setErrors({});
    setStage('details');
  };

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
      await WebBrowser.openBrowserAsync(
        buildGuestCheckoutUrl({ caseId: caseId!, guestCheckoutToken: token }),
        {
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
          controlsColor: colors.primary,
        },
      );
    } catch {
      Alert.alert(t('serviceDetail.cannotOpenLink'), t('serviceDetail.tryAgainLater'));
    }
  };

  const pickFile = async () => {
    if (!accessToken) {
      Alert.alert(t('book.signInToUpload'), t('book.signInToUploadHint'));
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({ multiple: false });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.uri) return;
    const allowed = isAllowedDocumentUpload({
      name: asset.name ?? 'document',
      mimeType: asset.mimeType ?? undefined,
      size: asset.size,
    });
    if (!allowed.ok) {
      Alert.alert(
        t('book.uploadFailed'),
        allowed.reason === 'size' ? t('book.fileTooLarge') : t('book.unsupportedFile'),
      );
      return;
    }
    try {
      const uploaded = await uploadMutation.mutateAsync({
        uri: asset.uri,
        name: asset.name ?? 'document',
        mimeType: asset.mimeType ?? undefined,
      });
      setUploadedDocuments((prev) => [...prev, { id: uploaded.id, name: uploaded.name }]);
    } catch (error) {
      Alert.alert(t('book.uploadFailed'), error instanceof Error ? error.message : t('book.retryMessage'));
    }
  };

  const takePhoto = async () => {
    if (!accessToken) {
      Alert.alert(t('book.signInToUpload'), t('book.signInToUploadHint'));
      return;
    }
    const permissions = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissions.granted) {
      Alert.alert(t('book.permissionRequired'), t('book.cameraAccessNeeded'));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.uri) return;
    const allowed = isAllowedDocumentUpload({
      name: 'camera-upload.jpg',
      mimeType: 'image/jpeg',
      size: asset.fileSize,
    });
    if (!allowed.ok) {
      Alert.alert(
        t('book.uploadFailed'),
        allowed.reason === 'size' ? t('book.fileTooLarge') : t('book.unsupportedFile'),
      );
      return;
    }
    try {
      const uploaded = await uploadMutation.mutateAsync({
        uri: asset.uri,
        name: 'camera-upload.jpg',
        mimeType: 'image/jpeg',
      });
      setUploadedDocuments((prev) => [...prev, { id: uploaded.id, name: uploaded.name }]);
    } catch (error) {
      Alert.alert(t('book.uploadFailed'), error instanceof Error ? error.message : t('book.retryMessage'));
    }
  };

  const submitBooking = async () => {
    if (bookingMutation.isPending || submitted) return;
    if (!validateService() || !validateDetails()) return;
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
        source: 'mobile-app',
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
        if (isGuest) updateGuestProfile({ name: fullName, email, phone });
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
          style={{ backgroundColor: `${colors.border}88` }}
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
        <Pressable onPress={() => router.push('/(tabs)/contact')} accessibilityRole="link">
          <Text className="text-sm font-semibold underline" style={{ color: colors.primary }}>
            {t('book.contactTeam')}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const renderService = () => (
    <View style={{ gap: 16 }}>
      <View>
        <Text style={{ color: colors.foreground, fontSize: 22, fontWeight: '800' }}>
          {t('book.serviceRequirements')}
        </Text>
        <Text style={{ color: colors.muted, marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          {t('book.chooseServiceHint')}
        </Text>
      </View>

      <Card shadow="medium">
        <Text className="text-xs font-semibold uppercase tracking-wide" style={{ color: colors.mutedText }}>
          {t('book.service')}
        </Text>
        <Text className="mt-1 text-lg font-bold" style={{ color: colors.foreground }}>
          {serviceTitle}
        </Text>
        <Text className="mt-2 text-base font-semibold" style={{ color: siam.blue.DEFAULT }}>
          {startingPriceLine}
        </Text>
        <Text className="mt-1 text-xs" style={{ color: colors.mutedText }}>
          {t('book.quoteNote')}
        </Text>
        {renderTrustRow()}
        <View className="mt-4">
          <Button label={t('book.changeService')} variant="secondary" onPress={onChangeService} />
        </View>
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
    </View>
  );

  const renderQuote = () => (
    <View style={{ gap: 16 }}>
      <View>
        <Text style={{ color: colors.foreground, fontSize: 22, fontWeight: '800' }}>
          {t('book.quoteTitle')}
        </Text>
        <Text style={{ color: colors.muted, marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          {t('book.quoteSubtitle')}
        </Text>
      </View>

      <Card shadow="medium">
        <Text className="text-xs font-semibold uppercase tracking-wide" style={{ color: colors.mutedText }}>
          {t('book.service')}
        </Text>
        <Text className="mt-1 text-lg font-bold" style={{ color: colors.foreground }}>
          {serviceTitle}
        </Text>
        <Text className="mt-3 text-2xl font-extrabold" style={{ color: siam.blue.DEFAULT }}>
          {startingPriceLine}
        </Text>
        <Text className="mt-2 text-sm leading-5" style={{ color: colors.mutedText }}>
          {t('book.quoteNote')}
        </Text>
        {renderTrustRow()}
      </Card>

      <Card>
        <Text className="font-semibold" style={{ color: colors.foreground }}>
          {t('book.requirements')}
        </Text>
        {requirementFields.map((field) => (
          <Text key={field.id} className="mt-2" style={{ color: colors.foreground }}>
            {t(field.labelKey)}: {req[field.id] ?? '—'}
          </Text>
        ))}
        <Pressable onPress={() => setStage('service')} className="mt-3">
          <Text style={{ color: siam.blue.DEFAULT, fontWeight: '700' }}>{t('book.editRequirements')}</Text>
        </Pressable>
      </Card>

      {quoteAccepted ? (
        <View
          style={{
            borderRadius: radius.lg,
            backgroundColor: `${colors.success}18`,
            padding: 12,
          }}
        >
          <Text style={{ color: colors.success, fontWeight: '700' }}>{t('book.quoteAccepted')}</Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Button label={t('book.continueWithQuote')} variant="accent" gradient onPress={acceptQuote} />
          <Button label={t('book.editRequirements')} variant="secondary" onPress={() => setStage('service')} />
        </View>
      )}
      {errors.quote ? (
        <Text style={{ color: colors.danger, fontSize: 13 }}>{errors.quote}</Text>
      ) : null}
    </View>
  );

  const renderDetails = () => (
    <View style={{ gap: 16 }}>
      <View>
        <Text style={{ color: colors.foreground, fontSize: 22, fontWeight: '800' }}>
          {t('book.clientDetails')}
        </Text>
        <Text style={{ color: colors.muted, marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          {serviceTitle}
        </Text>
      </View>

      <Input
        label={t('auth.fullName')}
        placeholder={t('auth.fullName')}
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
        keyboardType="email-address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setErrors((e) => ({ ...e, email: '' }));
        }}
        error={errors.email}
      />
      <Input
        label={t('auth.phone')}
        placeholder="+66…"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={(v) => {
          setPhone(v);
          setErrors((e) => ({ ...e, phone: '' }));
        }}
        error={errors.phone}
      />
      <Input
        label={t('book.optionalNote')}
        placeholder={t('book.optionalNote')}
        multiline
        textAlignVertical="top"
        value={notes}
        onChangeText={setNotes}
        className="min-h-[88px]"
      />

      <Card>
        <Text className="font-semibold" style={{ color: colors.foreground }}>
          {t('book.documents')}
        </Text>
        <Text className="mt-1 text-sm leading-5" style={{ color: colors.mutedText }}>
          {t('book.uploadLaterHint')}
        </Text>
        <View className="mt-3 flex-row gap-2">
          <View className="flex-1">
            <Button
              label={t('book.uploadFile')}
              onPress={() => void pickFile()}
              disabled={uploadMutation.isPending}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('book.camera')}
              variant="secondary"
              onPress={() => void takePhoto()}
              disabled={uploadMutation.isPending}
            />
          </View>
        </View>
        {uploadedDocuments.map((doc) => (
          <Text key={doc.id} className="mt-2 text-sm" style={{ color: colors.mutedText }}>
            • {doc.name}
          </Text>
        ))}
      </Card>
    </View>
  );

  const renderConfirm = () => (
    <View style={{ gap: 14 }}>
      <View>
        <Text style={{ color: colors.foreground, fontSize: 22, fontWeight: '800' }}>
          {t('book.reviewConfirm')}
        </Text>
      </View>

      <Card shadow="medium">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm" style={{ color: colors.mutedText }}>
            {t('book.service')}
          </Text>
          <Pressable onPress={() => setStage('service')}>
            <Text style={{ color: siam.blue.DEFAULT, fontWeight: '700' }}>{t('book.editRequirements')}</Text>
          </Pressable>
        </View>
        <Text className="mt-1 text-lg font-bold" style={{ color: colors.foreground }}>
          {serviceTitle}
        </Text>
        <Text className="mt-2 text-base font-semibold" style={{ color: siam.blue.DEFAULT }}>
          {startingPriceLine}
        </Text>
        {requirementFields.map((field) => (
          <Text key={field.id} className="mt-1" style={{ color: colors.foreground }}>
            {t(field.labelKey)}: {req[field.id] ?? '—'}
          </Text>
        ))}
      </Card>

      <Card>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm" style={{ color: colors.mutedText }}>
            {t('book.client')}
          </Text>
          <Pressable onPress={() => setStage('details')}>
            <Text style={{ color: siam.blue.DEFAULT, fontWeight: '700' }}>{t('book.editContact')}</Text>
          </Pressable>
        </View>
        <Text className="mt-1 font-semibold" style={{ color: colors.foreground }}>
          {fullName}
        </Text>
        <Text style={{ color: colors.muted }}>{email}</Text>
        <Text style={{ color: colors.muted }}>{phone}</Text>
        {notes.trim() ? (
          <Text className="mt-2" style={{ color: colors.foreground }}>
            {t('book.notes')}: {notes}
          </Text>
        ) : null}
        <Text className="mt-3 text-sm" style={{ color: colors.mutedText }}>
          {t('book.documentsCount', { count: uploadedDocuments.length })}
        </Text>
      </Card>
    </View>
  );

  const renderSuccess = () => {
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
        <Text className="text-center text-xl font-bold" style={{ color: colors.success }}>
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
              backgroundColor: `${siam.blue.DEFAULT}12`,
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
            onPress={() => router.push(isGuest ? '/(auth)/login' : '/(tabs)/cases')}
          />
          <Button label={t('book.chatWhatsApp')} variant="secondary" onPress={() => void openWhatsApp()} />
          <Button label={t('tabs.home')} variant="secondary" onPress={() => router.replace('/(tabs)/home')} />
        </View>
      </Card>
    );
  };

  const primaryLabel =
    stage === 'service'
      ? t('book.continue')
      : stage === 'quote'
        ? quoteAccepted
          ? t('book.continue')
          : t('book.continueWithQuote')
        : stage === 'details'
          ? t('book.reviewBooking')
          : bookingMutation.isPending
            ? t('book.submitting')
            : t('book.confirmSubmit');

  const hidePrimary = stage === 'quote' && !quoteAccepted;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background }}>
        <View style={{ paddingHorizontal: spacing.screenPaddingX, paddingTop: 8, paddingBottom: 4 }}>
          <Text style={{ color: colors.foreground, fontSize: 22, fontWeight: '800' }}>{t('book.title')}</Text>
          <Text style={{ color: colors.muted, marginTop: 4, fontSize: 13 }}>{serviceTitle}</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? tabBarHeight : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            paddingHorizontal: spacing.screenPaddingX,
            paddingTop: 12,
            gap: 14,
            paddingBottom: 28,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          {!submitted ? <BookingProgress stages={stages} currentIndex={Math.max(stageIndex, 0)} /> : null}

          {draftReady ? (
            <Animated.View
              style={{
                opacity: transition,
                transform: [
                  {
                    translateY: transition.interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              }}
            >
              {submitted
                ? renderSuccess()
                : stage === 'service'
                  ? renderService()
                  : stage === 'quote'
                    ? renderQuote()
                    : stage === 'details'
                      ? renderDetails()
                      : renderConfirm()}
            </Animated.View>
          ) : (
            <Text style={{ color: colors.mutedText }}>{t('common.loading')}</Text>
          )}

          {draftReady ? renderHelpFooter() : null}
        </ScrollView>

        {draftReady && !submitted && !hidePrimary ? (
          <StickyBookingBar
            primaryLabel={primaryLabel}
            onPrimary={() => {
              if (stage === 'confirm') void submitBooking();
              else if (stage === 'quote' && !quoteAccepted) acceptQuote();
              else goNext();
            }}
            primaryDisabled={bookingMutation.isPending || uploadMutation.isPending}
            secondaryLabel={stage === 'service' ? t('book.changeService') : t('common.back')}
            onSecondary={stage === 'service' ? onChangeService : goBack}
            secondaryDisabled={bookingMutation.isPending}
          />
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
