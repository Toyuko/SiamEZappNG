import { useCallback } from 'react';
import { useRouter } from 'expo-router';

import { t } from '../lib/i18n/i18n';

/**
 * Back props for `PageHeader` on root stack screens, which have no native header.
 * Falls back to Home when the screen was opened directly, e.g. from a deep link.
 */
export function useHeaderBack() {
  const router = useRouter();
  const onBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  }, [router]);

  return { onBack, backLabel: t('common.back') };
}
