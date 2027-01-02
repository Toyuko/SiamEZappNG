import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

let installed = false;

/**
 * Connect TanStack Query to React Native lifecycle (it only knows browser
 * events by default):
 * - online/offline from NetInfo → queries pause offline and resume on reconnect
 * - app foreground from AppState → stale queries refresh when the user returns
 */
export function installQueryLifecycle() {
  if (installed || Platform.OS === 'web') {
    // The web build already gets window focus / online events.
    return;
  }
  installed = true;

  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      // Android reports isInternetReachable=null while Wi-Fi is usable; only an explicit disconnect is offline.
      setOnline(state.isConnected !== false);
    }),
  );

  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      handleFocus(status === 'active');
    });
    return () => subscription.remove();
  });
}
