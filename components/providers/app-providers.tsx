import { PropsWithChildren, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { OfflineBanner } from '../network/OfflineBanner';
import { ToastProvider } from '../ui/Toast';
import { AppErrorBoundary } from './AppErrorBoundary';
import { usePushNotifications } from '../../hooks/use-push-notifications';
import { setI18nLanguage } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { getAppQueryClient } from '../../lib/query/query-client';
import { installQueryLifecycle } from '../../lib/query/query-lifecycle';
import { useTheme } from '../../lib/theme/theme';

installQueryLifecycle();

function AppEnvironment() {
  const language = useLanguageStore((state) => state.language);
  const { isDark } = useTheme();

  usePushNotifications();

  useEffect(() => {
    setI18nLanguage(language);
  }, [language]);

  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

export function AppProviders({ children }: PropsWithChildren) {
  const queryClient = getAppQueryClient();

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <AppEnvironment />
            <OfflineBanner />
            {children}
          </ToastProvider>
        </QueryClientProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
