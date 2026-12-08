import 'react-native-gesture-handler';
import '../global.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { enableScreens } from 'react-native-screens';

import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
} from '@expo-google-fonts/geist';

import { AppProviders } from '../components/providers/app-providers';
import { VoiceFirstProvider } from '../components/voice/VoiceFirstProvider';
import { LaunchAnimation } from '../components/ui/LaunchAnimation';
import { SupportChatHost } from '../features/support';
import { useAuth } from '../hooks/use-auth';
import { LaunchAnimationProvider } from '../hooks/use-launch-animation';
import { useSoftLaunch } from '../hooks/use-soft-launch';
import { useAutoUpdate } from '../hooks/useAutoUpdate';
import { trackFunnel } from '../lib/analytics/funnel';
import { isCorporateRole } from '../lib/auth/role';
import { SOFT_LAUNCH_DEFERRED_ROUTES } from '../lib/soft-launch';
import { useLanguageStore } from '../lib/i18n/useLanguageStore';
import { installDefaultFont } from '../lib/theme/install-default-font';
import { useAuthStore } from '../store/auth-store';

// Work around Android Fabric mount race in some navigation transitions.
// Keep native screens enabled on iOS for memory and transition performance.
enableScreens(Platform.OS !== 'android');

// Apply Geist as the default font on native (web uses global.css).
installDefaultFont();

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const softLaunch = useSoftLaunch();
  const language = useLanguageStore((state) => state.language);
  const { bootstrapSession } = useAuth();
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const userRole = useAuthStore((state) => state.userRole);
  const apiRole = useAuthStore((state) => state.user?.role);
  const isFreelancer = userRole === 'freelancer' || apiRole === 'freelancer';
  const isCorporate = isCorporateRole(userRole, apiRole);
  // Non-blocking: Geist applies as soon as it loads (web also wires it via CSS).
  useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });
  const isE2E = process.env.EXPO_PUBLIC_E2E === 'true';
  const { checkForUpdate } = useAutoUpdate();
  // Keep the navigator mounted; only gate the launch overlay on bootstrap/fonts.
  const isReady = !isBootstrapping && (fontsLoaded || Boolean(fontError) || isE2E);
  const [launchComplete, setLaunchComplete] = useState(isE2E);
  const launchVariant = accessToken && !isGuest ? 'brief' : 'full';

  const launchContext = useMemo(
    () => ({ launchComplete: launchComplete || isE2E }),
    [isE2E, launchComplete],
  );
  const handleLaunchComplete = useCallback(() => setLaunchComplete(true), []);

  // Fallback: never leave the launch overlay blocking the app if the animation callback fails.
  useEffect(() => {
    if (launchComplete || !isReady) {
      return;
    }
    const fallbackMs = launchVariant === 'brief' ? 1_200 : 2_000;
    const timeout = setTimeout(() => setLaunchComplete(true), fallbackMs);
    return () => clearTimeout(timeout);
  }, [isReady, launchComplete, launchVariant]);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  useEffect(() => {
    trackFunnel('app_opened');
  }, []);

  useEffect(() => {
    if (!launchComplete) {
      return;
    }
    void checkForUpdate();
  }, [checkForUpdate, launchComplete]);

  useEffect(() => {
    if (fontError && __DEV__) {
      console.warn('[fonts] Icon fonts failed to load', fontError);
    }
  }, [fontError]);

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }

    const isProtectedRoute = segments[0] !== '(auth)';
    const inAuthGroup = segments[0] === '(auth)';
    const [topLevel, tabRoute] = segments as string[];
    const isCorporateTab =
      tabRoute === 'corporate' ||
      tabRoute === 'corporate-jobs' ||
      tabRoute === 'corporate-ads' ||
      tabRoute === 'corporate-profile';
    const isSensitiveRoute =
      topLevel === 'cases' ||
      topLevel === 'client' ||
      topLevel === 'documents' ||
      topLevel === 'dashboard' ||
      topLevel === 'payments' ||
      topLevel === 'freelancer' ||
      (topLevel === '(tabs)' &&
        (tabRoute === 'dashboard' ||
          tabRoute === 'cases' ||
          tabRoute === 'documents' ||
          tabRoute === 'goals' ||
          tabRoute === 'life-events' ||
          tabRoute === 'saved' ||
          tabRoute === 'workflows' ||
          tabRoute === 'seller' ||
          tabRoute === 'profile' ||
          tabRoute === 'freelancer' ||
          isCorporateTab));
    const isAuthenticated = Boolean(accessToken) && !isGuest;
    const hitsDeferredRoute =
      SOFT_LAUNCH_DEFERRED_ROUTES.has(topLevel) ||
      (topLevel === '(tabs)' && SOFT_LAUNCH_DEFERRED_ROUTES.has(tabRoute));
    const freelancersAllowed =
      softLaunch.showFreelancers &&
      (topLevel === 'freelancers' || (topLevel === '(tabs)' && tabRoute === 'freelancers'));
    const smartMatchAllowed = topLevel === 'smart-match' && softLaunch.showSmartMatch;
    const deferredSoftLaunchRoute =
      softLaunch.enabled && hitsDeferredRoute && !freelancersAllowed && !smartMatchAllowed;

    if (!accessToken && !isGuest && isProtectedRoute) {
      router.replace('/(auth)/login');
      return;
    }
    if (isGuest && isSensitiveRoute) {
      router.replace('/(auth)/login');
      return;
    }
    if (deferredSoftLaunchRoute) {
      router.replace('/(tabs)/home');
      return;
    }
    if (isAuthenticated && userRole === 'client' && (topLevel === 'freelancer' || tabRoute === 'freelancer')) {
      router.replace('/(tabs)/dashboard');
      return;
    }
    if (isAuthenticated && !isCorporate && isCorporateTab) {
      router.replace(isFreelancer ? '/(tabs)/freelancer' : '/(tabs)/dashboard');
      return;
    }
    if (isAuthenticated && isCorporate && (topLevel === 'freelancer' || tabRoute === 'freelancer')) {
      router.replace('/(tabs)/corporate');
      return;
    }
    if (isAuthenticated && inAuthGroup) {
      if (isCorporate) {
        router.replace('/(tabs)/corporate');
      } else if (isFreelancer) {
        router.replace('/(tabs)/freelancer');
      } else {
        router.replace('/(tabs)/home');
      }
      return;
    }
  }, [
    accessToken,
    isBootstrapping,
    isCorporate,
    isFreelancer,
    isGuest,
    router,
    segments,
    softLaunch.enabled,
    softLaunch.showFreelancers,
    userRole,
  ]);

  return (
    <LaunchAnimationProvider value={launchContext}>
      <View style={{ flex: 1 }}>
        {/*
          `t()` is not reactive, so most screens kept the old language after EN ⇄ TH.
          Keying the navigator remounts screens in the new language; React Navigation
          keeps navigation state in the container, so the user stays on the same route.
        */}
        <Stack key={language} screenOptions={{ headerShown: false }} />
        {!launchComplete ? (
          <LaunchAnimation ready={isReady} variant={launchVariant} onComplete={handleLaunchComplete} />
        ) : null}
      </View>
    </LaunchAnimationProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <VoiceFirstProvider>
        <RootNavigator />
        <SupportChatHost />
      </VoiceFirstProvider>
    </AppProviders>
  );
}
