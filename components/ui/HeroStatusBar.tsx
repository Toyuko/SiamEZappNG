import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/**
 * Light status bar icons for screens whose navy hero runs under the status bar.
 *
 * Tab screens stay mounted, so it applies only while the screen is focused; otherwise the
 * app-wide style from `AppProviders` (dark icons in the light theme) takes over again.
 * Use it only under a header that does not scroll away.
 */
export function HeroStatusBar() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}
