import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Light selection tick for meaningful choices (language, theme, filters, picker options) —
 * not for every tap (siamez-ui skill §5). No-op on web. Fire-and-forget: a device without a
 * haptic engine must never block or break the selection.
 */
export function selectionHaptic(): void {
  if (Platform.OS === 'web') {
    return;
  }
  Haptics.selectionAsync().catch((error: unknown) => {
    console.warn('selectionHaptic failed', error);
  });
}
