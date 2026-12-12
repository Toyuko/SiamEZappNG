import 'react-native-gesture-handler';
import '../global.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { enableScreens } from 'react-native-screens';

import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
} from '@expo-google-fonts/geist';
import {
  IBMPlexSansThai_400Regular,
  IBMPlexSansThai_500Medium,
  IBMPlexSansThai_600SemiBold,
  IBMPlexSansThai_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-thai';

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
import { getLoginReturnPath, setLoginReturnPath } from '../lib/navigation/login-return';
import { resolveRouteRedirect } from '../lib/navigation/route-guard';
import { rootStackScreenOptions } from '../lib/navigation/stack-options';
import { SOFT_LAUNCH_DEFERRED_ROUTES } from '../lib/soft-launch';
import { useLanguageStore } from '../lib/i18n/useLanguageStore';
import { installDefaultFont } from '../lib/theme/install-default-font';
import { installPressableStyleFix } from '../lib/ui/install-pressable-style-fix';
import { useTheme } from '../lib/theme/theme';
import { useAuthStore } from '../store/auth-store';

// Native screens on every platform (the library default, stated explicitly). Android had them
// off to dodge a Fabric "addViewAt … already has a parent" crash on SDK 55. On SDK 58
// (RN 0.88, react-native-screens 4.31) that crash no longer reproduces on an API 36 emulator,
// with or without the one-frame redirect deferral below (tested 2026-12-09).
enableScreens(true);

// Apply Geist as the default font on native (web uses global.css).
installDefaultFont();
// Pressable style functions on native — see lib/ui/install-pressable-style-fix.tsx.
installPressableStyleFix();

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const softLaunch = useSoftLaunch();
  const language = useLanguageStore((state) => state.language);
  const { colors } = useTheme();
  const stackOptions = useMemo(() => rootStackScreenOptions(colors, language), [colors, language]);
  const { bootstrapSession } = useAuth();
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const userRole = useAuthStore((state) => state.userRole);
  const apiRole = useAuthStore((state) => state.user?.role);
  const isFreelancer = userRole === 'freelancer' || apiRole === 'freelancer';
  const isCorporate = isCorporateRole(userRole, apiRole);
  // Non-blocking: Geist and IBM Plex Sans Thai apply as soon as they load (web also wires
  // them via CSS). The active language picks the family; see lib/theme/install-default-font.ts.
  useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
    IBMPlexSansThai_400Regular,
    IBMPlexSansThai_500Medium,
    IBMPlexSansThai_600SemiBold,
    IBMPlexSansThai_700Bold,
  });
  // Ionicons is only used for brand logos (components/ui/Icon.tsx); every other icon is Lucide SVG.
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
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
    // Allow the full intro clip (~12s) + fade before force-dismissing.
    const fallbackMs = launchVariant === 'brief' ? 4_000 : 14_000;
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

    // Signed in and redirected, or backed out of login: the return path is used up.
    if (segments[0] !== '(auth)') {
      setLoginReturnPath(null);
    }

    const target = resolveRouteRedirect({
      segments,
      accessToken,
      isGuest,
      userRole,
      isFreelancer,
      isCorporate,
      softLaunch: {
        enabled: softLaunch.enabled,
        showFreelancers: softLaunch.showFreelancers,
        showSmartMatch: softLaunch.showSmartMatch,
      },
      deferredRoutes: SOFT_LAUNCH_DEFERRED_ROUTES,
      returnTo: getLoginReturnPath(),
    });
    if (!target) {
      return;
    }
    // Defer one frame. On SDK 55, replacing the route in the same commit that focused a tab
    // crashed Android Fabric ("addViewAt: … The specified child already has a parent"), e.g. a
    // guest opening siamez://cases. No longer reproducible on SDK 58; kept as a cheap safeguard.
    const frame = requestAnimationFrame(() => router.replace(target as Href));
    return () => cancelAnimationFrame(frame);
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
    softLaunch.showSmartMatch,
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
        <Stack key={language} screenOptions={stackOptions} />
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
