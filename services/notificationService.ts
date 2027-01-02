import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { api } from '../lib/api';
import { t } from '../lib/i18n/i18n';
import { getNotifications, isAndroidExpoGo } from '../lib/notifications/load-notifications';
import {
  EZ_CHANNEL_ID,
  EZ_NOTIFICATION_SOUND,
  LEGACY_CHANNEL_ID,
  LEGACY_NOTIFICATION_SOUND,
  TEST_NOTIFICATION_TYPE,
} from '../lib/notifications/sounds';
import { siam } from '../lib/theme/tokens';

export { EZ_CHANNEL_ID, EZ_NOTIFICATION_SOUND, TEST_NOTIFICATION_TYPE };

export const CHAT_MESSAGE_NOTIFICATION_TYPE = 'chat_message';
export const AUTO_APPROVAL_NOTIFICATION_TYPE = 'auto_approval';

/** Short double buzz for `ez-alerts` (ms: wait, buzz, pause, buzz). */
const EZ_VIBRATION_PATTERN = [0, 250, 150, 250];
const TEST_NOTIFICATION_DELAY_SECONDS = 2;

const notifications = getNotifications();

if (notifications) {
  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      // Android needs this for the heads-up banner; the channel plays `ez_trumpet.wav`.
      // iOS/web: we play the same EZ cue ourselves in the received listener / toast helpers.
      shouldPlaySound: Platform.OS === 'android',
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function canRegisterPushToken() {
  if (Platform.OS === 'web') {
    return false;
  }
  if (!Device.isDevice) {
    return false;
  }
  // Remote push was removed from Android Expo Go in SDK 53. Importing the
  // module throws, so registration is limited to dev and release builds.
  if (isAndroidExpoGo()) {
    return false;
  }
  return true;
}

let channelsReady: Promise<void> | null = null;

/**
 * Creates the Android notification channels. Safe to call often (runs once per launch)
 * and on every platform (no-op off Android). Called at app start, not only after a push
 * token is obtained, so local notifications on emulators and dev builds get the sound too.
 */
export function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') {
    return Promise.resolve();
  }
  const notificationsModule = getNotifications();
  if (!notificationsModule) {
    return Promise.resolve();
  }

  channelsReady ??= (async () => {
    await notificationsModule.setNotificationChannelAsync(EZ_CHANNEL_ID, {
      name: t('notifications.channelName'),
      importance: notificationsModule.AndroidImportance.HIGH,
      sound: EZ_NOTIFICATION_SOUND,
      enableVibrate: true,
      vibrationPattern: EZ_VIBRATION_PATTERN,
      lightColor: siam.blue.DEFAULT,
    });
    // Kept for pushes that do not name a channel yet; Android ignores the sound if the
    // channel already exists on this install.
    await notificationsModule.setNotificationChannelAsync(LEGACY_CHANNEL_ID, {
      name: t('notifications.legacyChannelName'),
      importance: notificationsModule.AndroidImportance.HIGH,
      sound: LEGACY_NOTIFICATION_SOUND,
      enableVibrate: true,
    });
  })().catch((error: unknown) => {
    channelsReady = null; // allow a retry on the next call
    throw error;
  });

  return channelsReady;
}

/** Returns whether notifications may be shown, asking the user once if not decided yet. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const notificationsModule = getNotifications();
  if (!notificationsModule) {
    return false;
  }

  const existing = await notificationsModule.getPermissionsAsync();
  if (existing.status === 'granted') {
    return true;
  }
  if (existing.canAskAgain === false) {
    return false;
  }

  const requested = await notificationsModule.requestPermissionsAsync();
  return requested.status === 'granted';
}

export type TestNotificationOptions = {
  /** Seconds before the notification fires; long enough to background the app. Default 2. */
  delaySeconds?: number;
};

/**
 * Schedules a local notification with the EZ trumpet so users can check sound and banner.
 * Returns the notification id, or `null` on web or when notifications are not allowed.
 */
export async function sendTestNotification(
  options: TestNotificationOptions = {},
): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  const notificationsModule = getNotifications();
  if (!notificationsModule) {
    return null;
  }

  // Android 13+ only shows the permission prompt once a channel exists.
  await ensureNotificationChannels();

  if (!(await ensureNotificationPermission())) {
    return null;
  }

  const seconds = Math.max(1, options.delaySeconds ?? TEST_NOTIFICATION_DELAY_SECONDS);

  return notificationsModule.scheduleNotificationAsync({
    content: {
      title: t('notifications.testTitle'),
      body: t('notifications.testBody'),
      sound: EZ_NOTIFICATION_SOUND,
      data: { type: TEST_NOTIFICATION_TYPE },
    },
    trigger: {
      type: notificationsModule.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: EZ_CHANNEL_ID,
    },
  });
}

export async function registerPushTokenWithBackend(): Promise<string | null> {
  if (!canRegisterPushToken()) {
    return null;
  }

  const notificationsModule = getNotifications();
  if (!notificationsModule) {
    return null;
  }

  await ensureNotificationChannels();

  if (!(await ensureNotificationPermission())) {
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

  if (!projectId) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(
        '[push] Missing EAS projectId (run `eas init`). Skipping Expo push token registration.',
      );
    }
    return null;
  }

  let pushToken;
  try {
    pushToken = await notificationsModule.getExpoPushTokenAsync({ projectId });
  } catch (error) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[push] Failed to get Expo push token', error);
    }
    return null;
  }

  await api.post('/api/users/push-token', { token: pushToken.data });

  return pushToken.data;
}

/** Best-effort server-side push token cleanup on logout. Errors are ignored. */
export async function unregisterPushTokenFromBackend(): Promise<void> {
  try {
    await api.delete('/api/users/push-token');
  } catch {
    // ignore — logout must continue
  }
}

export function isTestNotification(data: Record<string, unknown> | undefined): boolean {
  return data?.type === TEST_NOTIFICATION_TYPE;
}

export function getNotificationJobId(
  data: Record<string, unknown> | undefined,
): string | null {
  if (isTestNotification(data)) {
    return null;
  }
  const jobId = data?.jobId;
  return typeof jobId === 'string' && jobId.length > 0 ? jobId : null;
}
